import voluptuous as vol
from aiohttp import ClientError
from homeassistant import config_entries
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.selector import TextSelector, TextSelectorConfig

from .api import DOMAIN, lookup


class Flow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        errors = {}
        if user_input:
            self.pending = [s.strip() for s in user_input["addresses"].splitlines() if s.strip()]
            self.selected = {}
            if self.pending:
                return await self.resolve()
            errors["base"] = "invalid"
        return self.form(errors)

    def form(self, errors, line=""):
        return self.async_show_form(step_id="user", errors=errors,
            description_placeholders={"line": line},
            data_schema=vol.Schema({vol.Required("addresses", default=getattr(self, "original", "")):
                                    TextSelector(TextSelectorConfig(multiline=True))}))

    async def resolve(self):
        if not self.selected:
            self.original = "\n".join(self.pending)
        while self.pending:
            line = self.pending.pop(0)
            try:
                self.choices = await lookup(async_get_clientsession(self.hass), line)
            except (ClientError, TimeoutError, ValueError, KeyError, TypeError):
                return self.form({"base": "cannot_connect"}, line)
            if not self.choices:
                return self.form({"base": "invalid"}, line)
            if len(self.choices) > 1:
                return await self.async_step_choose()
            self.selected.update(self.choices)
        existing = {a["key"] for e in self._async_current_entries() for a in e.data["addresses"]}
        if existing.intersection(self.selected):
            return self.form({"base": "duplicate"})
        return self.async_create_entry(title=", ".join(a["label"] for a in self.selected.values()),
                                       data={"addresses": list(self.selected.values())})

    async def async_step_choose(self, user_input=None):
        if user_input:
            key = user_input["choice"]
            self.selected[key] = self.choices[key]
            return await self.resolve()
        return self.async_show_form(step_id="choose", data_schema=vol.Schema({
            vol.Required("choice"): vol.In({k: a["label"] for k, a in self.choices.items()})}))
