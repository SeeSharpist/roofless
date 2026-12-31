// The "Coming up" dashboard card: what the sky has planned, as a list.
import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { tonight, type Night, type Place } from "../astro/sky.ts";
import { formatOf, homeOf, loadConfig } from "../ha/hass.ts";
import type { Hass } from "../ha/types.ts";
import { daysBetween, upcoming, type Upcoming } from "../tour/events.ts";
import { capital, date as day, time as clock } from "../tour/words.ts";
import { icons } from "./icons.ts";
import { openPlanetarium } from "./link.ts";
import { zoneAt } from "./places.ts";

export interface EventsConfig {
  type: string;
  name?: string;
  /** How many days ahead to look. */
  days?: number;
  /** The most events to list. */
  count?: number;
  latitude?: number;
  longitude?: number;
  time_zone?: string;
}

@customElement("roofless-events-view")
export class EventsView extends LitElement {
  @property({ attribute: false, hasChanged: () => false }) hass!: Hass;
  @property({ attribute: false }) config!: EventsConfig;
  @state() private events?: Upcoming[];
  @state() private hasPanel = true;
  private night?: Night;
  private place!: Place;
  private away = false;
  private timer = 0;
  private onVisible = () => !document.hidden && this.refresh();

  static styles = css`
    :host { display: block; container-type: inline-size; min-height: 100%; }
    .card {
      box-sizing: border-box; min-height: 100%; padding: 16px 10px 10px; color: #f4f6fd;
      font: 400 15px/1.35 Geist, system-ui, sans-serif; font-variant-numeric: tabular-nums;
    }
    h2 { margin: 0 8px 6px; font-size: 18px; font-weight: 560; letter-spacing: -.015em; line-height: 1.25; }
    ul { list-style: none; margin: 0; padding: 0; }
    li + li { border-top: 1px solid rgba(255,255,255,.1); }
    .row { display: grid; grid-template-columns: 88px 1fr; gap: 2px 12px; align-items: center; width: 100%; box-sizing: border-box; min-height: 56px; padding: 9px 8px; border: 0; border-radius: 14px; background: none; color: inherit; font: inherit; text-align: left; }
    button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
    button.row:hover { background: rgba(255,255,255,.08); }
    :focus-visible { outline: 2px solid #ffc6c2; outline-offset: -2px; }
    .when { color: #ffc6c2; font-size: 14px; font-weight: 500; white-space: nowrap; }
    .when small { display: block; font-weight: 400; }
    .what b { display: block; font-weight: 540; }
    small { font-size: 14px; color: rgba(226,232,250,.76); }
    .none { padding: 6px 8px 14px; margin: 0; color: rgba(226,232,250,.76); }
    .tour { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; height: 46px; margin-top: 8px; border: 0; border-radius: 999px; background: rgba(255,255,255,.12); box-shadow: inset 0 1px 0 rgba(255,255,255,.2); color: inherit; font: inherit; font-weight: 540; }
    .tour:hover { background: rgba(255,255,255,.2); }
    .tour svg { width: 18px; height: 18px; color: #ffc6c2; }
    @container (max-width: 330px) {
      .row { grid-template-columns: 1fr; }
      .when { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 10px; }
    }
  `;

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this.onVisible);
    this.timer = window.setInterval(() => this.refresh(), 600_000);
    this.refresh();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this.onVisible);
    clearInterval(this.timer);
  }

  async firstUpdated() {
    const c = this.config, home = homeOf(this.hass);
    this.away = c.latitude != null && c.longitude != null;
    this.place = this.away
      ? {
          name: c.name ?? "Elsewhere", latitude: c.latitude!, longitude: c.longitude!, elevation: 0,
          timeZone: c.time_zone ?? (await zoneAt(c.latitude!, c.longitude!)),
        }
      : home;
    this.refresh();
    try {
      this.hasPanel = (await loadConfig(this.hass)).panel;
    } catch {
      // An older or missing backend: the defaults are fine.
    }
  }

  /** The list only changes with the night; the wording of the days does more often. */
  private refresh() {
    if (!this.place || document.hidden) return;
    const now = new Date();
    const night = tonight(now, this.place);
    if (+night.start !== +(this.night?.start ?? 0)) {
      this.night = night;
      const days = Math.min(90, Math.max(1, this.config.days ?? 60));
      this.events = upcoming(night, this.place, {
        from: now < night.start ? now : night.start, days, nights: days, soonest: true,
        max: Math.max(1, this.config.count ?? 5),
      });
    }
    this.requestUpdate();
  }

  render() {
    if (!this.events) return html`<div class="card"></div>`;
    const f = formatOf(this.hass, this.place.timeZone);
    const now = new Date();
    const row = (e: Upcoming) => {
      const days = +e.date === +this.night!.start ? 0 : daysBetween(now, e.date, f.timeZone);
      const morning = e.at && e.date === e.at && +e.at < +this.night!.start;
      const when = days > 1 ? day(e.date, f) : days === 1 ? "Tomorrow" : e.timed || morning ? "Today" : "Tonight";
      const note = [e.timed && clock(e.date, f), e.note].filter(Boolean).join(". ");
      const body = html`<span class="when">${when}${days > 1 ? html`<small>in ${days} days</small>` : nothing}</span>
        <span class="what"><b>${e.title}</b>${note ? html`<small>${capital(note)}</small>` : nothing}</span>`;
      return html`<li>${this.hasPanel
        ? html`<button class="row" @click=${() => openPlanetarium({ event: e, place: this.away ? this.place : undefined })}>${body}</button>`
        : html`<div class="row">${body}</div>`}</li>`;
    };
    return html`<div class="card">
      <h2>${this.config.name ?? "Coming up in the sky"}</h2>
      ${this.events.length
        ? html`<ul>${this.events.map(row)}</ul>`
        : html`<p class="none">Nothing out of the ordinary for now. The stars are still there.</p>`}
      ${this.hasPanel ? html`<button class="tour" @click=${() => openPlanetarium({ tour: true, place: this.away ? this.place : undefined })}>${icons.play}Start tonight’s tour</button>` : nothing}
    </div>`;
  }
}
