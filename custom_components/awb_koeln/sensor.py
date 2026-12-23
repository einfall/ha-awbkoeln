from homeassistant.components.sensor import SensorEntity
from . import Base, today
from .api import BINS, countdown, title


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities(Next(c, k, name) for c in entry.runtime_data
                       for k, name in {None: "Nächste Abholung", **BINS}.items())


class Next(Base, SensorEntity):


    def __init__(self, coordinator, kind, name):
        super().__init__(coordinator, kind or "next", name)
        self.kind = kind

    def display_kind(self):
        if self.kind:
            return self.kind
        return next((row[1] for row in self.upcoming() if row[1] in BINS), None)

    @property
    def entity_picture(self):
        kind = self.display_kind()
        return f"/awb_koeln_static/{kind}.svg" if kind else None

    @property
    def icon(self):
        return {
            "brown": "mdi:leaf",
            "grey": "mdi:trash-can",
            "blue": "mdi:newspaper",
            "wertstoff": "mdi:recycle",
        }.get(self.display_kind(), "mdi:calendar-clock")

    def upcoming(self):
        now = today()
        rows = [i for i in self.coordinator.data if i[0] >= now
                and (self.kind is None or i[1] == self.kind)]
        return [i for i in rows if i[0] == rows[0][0]]

    @property
    def native_value(self):
        rows = self.upcoming()
        if not rows:
            return None
        when = countdown((rows[0][0]-today()).days)
        if self.kind:
            return when
        return when + " · " + ", ".join(BINS.get(i[1], i[1]) for i in rows)

    @property
    def extra_state_attributes(self):
        rows = self.upcoming()
        if not rows:
            return {}
        day = rows[0][0]
        attrs = {"datum": day.isoformat(), "tage": (day-today()).days,
                "tonnen": [BINS.get(i[1], i[1]) for i in rows],
                "verschiebungen": [title(i) for i in rows if i[2]],
                "adresse": self.coordinator.address["label"]}
        if self.kind is None:
            now = today()
            attrs["naechste_verschiebungen"] = [
                {"datum": d.isoformat(), "tonne": BINS[k], "hinweis": note}
                for d, k, note in self.coordinator.data
                if d >= now and k in BINS and note
            ][:5]
        return attrs
