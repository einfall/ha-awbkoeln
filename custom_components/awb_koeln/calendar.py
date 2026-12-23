from datetime import datetime, time, timedelta
from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from . import Base, TZ, today
from .api import title


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities(Pickups(c, "calendar", "Abfuhrkalender") for c in entry.runtime_data)


class Pickups(Base, CalendarEntity):
    def convert(self, item):
        day = item[0]
        return CalendarEvent(start=day, end=day + timedelta(days=1), summary=title(item),
                             location=self.coordinator.address["label"])

    @property
    def event(self):
        return next((self.convert(i) for i in self.coordinator.data if i[0] >= today()), None)

    async def async_get_events(self, hass, start_date, end_date):
        return [self.convert(i) for i in self.coordinator.data
                if datetime.combine(i[0], time.min, TZ) < end_date
                and datetime.combine(i[0]+timedelta(days=1), time.min, TZ) > start_date]
