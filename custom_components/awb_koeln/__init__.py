from datetime import timedelta
import logging
from pathlib import Path
from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from zoneinfo import ZoneInfo
from aiohttp import ClientError
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.update_coordinator import CoordinatorEntity, DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .api import DOMAIN, events, schedule

LOG = logging.getLogger(__name__)
TZ = ZoneInfo("Europe/Berlin")
PLATFORMS = ["calendar", "sensor"]


async def async_setup(hass, config):
    """Serve the bundled dashboard card once for all addresses."""
    base = "/awb_koeln_static"
    folder = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths([
        StaticPathConfig(base, str(folder), False)
    ])
    add_extra_js_url(hass, f"{base}/awb-koeln-card.js?v=1.1.1")
    return True


def today():
    return dt_util.now(TZ).date()


class Coordinator(DataUpdateCoordinator):
    def __init__(self, hass, entry, address):
        super().__init__(hass, LOG, name=DOMAIN, config_entry=entry,
                         update_interval=timedelta(hours=12))
        self.address = address
        self.cache = {}

    async def _async_update_data(self):
        year = today().year
        session = async_get_clientsession(self.hass)
        self.cache = {y: rows for y, rows in self.cache.items() if year <= y <= year+1}
        for y in (year, year+1):
            try:
                rows = await schedule(session, self.address, y)
                if rows:
                    self.cache[y] = rows
                elif y == year:
                    raise ValueError("Keine Termine im aktuellen Jahr")
            except (ClientError, TimeoutError, ValueError, TypeError, KeyError) as err:
                if y == year and y not in self.cache:
                    raise UpdateFailed(str(err)) from err
                LOG.warning("AWB-Abruf für %s fehlgeschlagen: %s", y, err)
        return events(set().union(*self.cache.values()))

    async def midnight(self, now):
        self.async_update_listeners()
        if today().year != min(self.cache, default=0):
            await self.async_request_refresh()


class Base(CoordinatorEntity):
    _attr_has_entity_name = True

    def __init__(self, coordinator, key, name):
        super().__init__(coordinator)
        a = coordinator.address
        self._attr_unique_id = a["key"] + "_" + key
        self._attr_name = name
        self._attr_device_info = {"identifiers": {(DOMAIN, a["key"])},
                                  "name": "AWB " + a["label"], "manufacturer": "AWB Köln"}


async def async_setup_entry(hass, entry):
    entry.runtime_data = []
    for address in entry.data["addresses"]:
        coordinator = Coordinator(hass, entry, address)
        await coordinator.async_config_entry_first_refresh()
        entry.runtime_data.append(coordinator)
    for coordinator in entry.runtime_data:
        entry.async_on_unload(async_track_time_change(hass, coordinator.midnight,
                                                      hour=0, minute=0, second=0))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass, entry):
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
