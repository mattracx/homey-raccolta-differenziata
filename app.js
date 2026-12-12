'use strict';

const Homey = require('homey');
const S = require('./lib/schedule');

const TICK_MS = 20 * 1000;
const SETTING_KEYS = ['schedule', 'customTypes', 'hiddenTypes', 'eveningCutoffHour'];

class RaccoltaDifferenziataApp extends Homey.App {

  async onInit() {
    this._tokens = {};
    this._lastDate = null;
    this._lastTexts = null;
    this._refreshTimer = null;

    this._seedDefaults();

    // Flow cards
    this.homey.flow.getConditionCard('today_has_waste')
      .registerRunListener(async (args) => S.matchesType(this._stateNow().today.types, args.type && args.type.id ? args.type.id : args.type));
    this.homey.flow.getConditionCard('tomorrow_has_waste')
      .registerRunListener(async (args) => S.matchesType(this._stateNow().tomorrow.types, args.type && args.type.id ? args.type.id : args.type));
    this._dayChangedTrigger = this.homey.flow.getTriggerCard('schedule_day_changed');

    // Global tokens
    await this._ensureToken('raccolta_oggi', { en: 'Collection today', it: 'Raccolta oggi' });
    await this._ensureToken('raccolta_domani', { en: 'Collection tomorrow', it: 'Raccolta domani' });

    const st = this._stateNow();
    this._lastDate = st.now.date;
    this._firedDate = (st.now.hour > 0 || st.now.minute >= 1) ? st.now.date : null;
    await this._updateTokens(st);

    // Settings changes (from the settings page) -> refresh tokens and tell widgets
    this.homey.settings.on('set', (key) => {
      if (SETTING_KEYS.includes(key)) this._scheduleRefresh();
    });
    this.homey.settings.on('unset', (key) => {
      if (SETTING_KEYS.includes(key)) this._scheduleRefresh();
    });

    // Local-midnight watcher (timezone-aware, robust against DST and clock changes)
    this.homey.setInterval(() => this._tick().catch((e) => this.error('tick failed', e && e.message)), TICK_MS);

    this.log(`Raccolta Differenziata ready (tz ${this._timezone()}) — today: ${st.today.text}, tomorrow: ${st.tomorrow.text}`);
  }

  // ---------- helpers ----------

  _timezone() {
    try { return this.homey.clock.getTimezone(); } catch (e) { return S.FALLBACK_TZ; }
  }

  _rawSettings() {
    const raw = {};
    for (const k of SETTING_KEYS) raw[k] = this.homey.settings.get(k);
    return raw;
  }

  _stateNow(now) {
    return S.computeState(this._rawSettings(), now || new Date(), this._timezone());
  }

  _seedDefaults() {
    // Persist the default schedule at first start so the settings page shows it right away.
    if (this.homey.settings.get('schedule') === null || this.homey.settings.get('schedule') === undefined) {
      this.homey.settings.set('schedule', S.DEFAULT_SCHEDULE);
    }
    if (this.homey.settings.get('eveningCutoffHour') === null || this.homey.settings.get('eveningCutoffHour') === undefined) {
      this.homey.settings.set('eveningCutoffHour', S.DEFAULT_CUTOFF);
    }
  }

  async _ensureToken(id, title) {
    try {
      this._tokens[id] = await this.homey.flow.getToken(id);
    } catch (e) {
      this._tokens[id] = null;
    }
    if (!this._tokens[id]) {
      this._tokens[id] = await this.homey.flow.createToken(id, { type: 'string', title, value: S.NONE_TEXT });
    }
  }

  async _updateTokens(st) {
    await this._tokens.raccolta_oggi.setValue(st.today.text);
    await this._tokens.raccolta_domani.setValue(st.tomorrow.text);
    this._lastTexts = `${st.today.text}|${st.tomorrow.text}`;
  }

  _scheduleRefresh() {
    if (this._refreshTimer) this.homey.clearTimeout(this._refreshTimer);
    this._refreshTimer = this.homey.setTimeout(() => {
      this._refreshTimer = null;
      this.refresh().catch((e) => this.error('refresh failed', e && e.message));
    }, 300);
  }

  /** Recompute tokens and notify any open widget. */
  async refresh() {
    const st = this._stateNow();
    await this._updateTokens(st);
    this._notifyWidgets(st);
    return st;
  }

  _notifyWidgets(st) {
    try {
      this.homey.api.realtime('schedule_updated', { mode: st.mode, today: st.today.text, tomorrow: st.tomorrow.text });
    } catch (e) { /* realtime is optional; widgets also poll */ }
  }

  async _tick() {
    const st = this._stateNow();
    // Midnight rollover: refresh tokens as soon as the local date changes
    if (st.now.date !== this._lastDate) {
      this._lastDate = st.now.date;
      await this._updateTokens(st);
      this._notifyWidgets(st);
    }
    // Trigger once per local day, at 00:01 (or the first tick after it)
    if (st.now.date !== this._firedDate && (st.now.hour > 0 || st.now.minute >= 1)) {
      this._firedDate = st.now.date;
      await this._dayChangedTrigger.trigger({ oggi: st.today.text, domani: st.tomorrow.text })
        .catch((e) => this.error('trigger failed', e && e.message));
    }
  }

  // ---------- widget API ----------

  getState() {
    return this._stateNow();
  }

}

module.exports = RaccoltaDifferenziataApp;
