class MobileActorSheetPF2e extends ActorSheetPF2e {
  static DEFAULT_OPTIONS = foundry.utils.mergeObject(super.DEFAULT_OPTIONS, {
    classes: ["mikes-sheet", "pf2e"],
    template: "modules/mikes-sheet/templates/mobile-actor-sheet.html",
    width: 400,
    height: "auto",
    resizable: true
  });

  /** Supply sheet data */
  async getData(options) {
    const data = await super.getData(options);

    data.hp = this.actor.system.attributes.hp ?? { value: 0, max: 0 };
    data.ac = this.actor.system.attributes.ac?.value ?? 0;
    data.strikes = this.actor.system.actions?.filter(a => a.type === "strike") ?? [];

    data.skills = Object.entries(this.actor.system.skills ?? {}).map(([slug, skill]) => ({
      slug,
      label: game.i18n.localize(skill.label),
      modifier: skill.mod,
      roll: skill.check.roll
    })).sort((a, b) => a.label.localeCompare(b.label));

    return data;
  }

  /** Activate listeners */
  activateListeners(html) {
    super.activateListeners(html);

    html.find(".roll-d20").on("click", () => {
      new Roll("1d20").evaluate({async: false}).toMessage({
        speaker: ChatMessage.getSpeaker({ actor: this.actor })
      });
    });

    html.find(".roll-skill").on("click", ev => {
      const slug = ev.currentTarget.dataset.slug;
      const skill = this.actor.system.skills[slug];
      if (skill?.check?.roll) skill.check.roll({ event: ev });
    });

    html.find(".roll-strike").on("click", ev => {
      const index = Number(ev.currentTarget.dataset.index);
      const strike = this.actor.system.actions[index];
      if (strike?.attack) strike.attack({ event: ev });
    });

    html.find(".open-mobile-view").on("click", () => {
      const actorId = this.actor.id;
      const url = `${window.location.origin}/game/mobile/${actorId}`;
      new QRPopup(url).render(true);
    });
  }
}

/** QR Code Popup using ApplicationV2 */
class QRPopup extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "qr-popup",
    title: "Mobile View QR Code",
    classes: ["qr-popup"],
    position: { width: 320, height: "auto" },
    window: { resizable: false },
    template: "modules/mikes-sheet/templates/qr-popup.html"
  };

  #url;
  constructor(url, options = {}) {
    super(options);
    this.#url = url;
  }

  async _prepareContext(_options) {
    return { url: this.#url };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const container = this.element.querySelector("#qrcode");
    new QRCode(container, { text: this.#url, width: 256, height: 256 });
  }
}

/** Register sheet + mobile route */
Hooks.once("init", () => {
  console.log("Mike's Mobile Sheet (PF2e, v13) | Initializing");

  Actors.registerSheet("mikes-sheet", MobileActorSheetPF2e, {
    types: ["character"],
    makeDefault: false,
    label: "Mike's Mobile Sheet (PF2e)"
  });
});

Hooks.once("ready", () => {
  const router = ui.router;
  if (!router) return;

  router.routes["mobile"] = async ([actorId]) => {
    const actor = game.actors.get(actorId);
    if (!actor) return ui.notifications.error("Actor not found.");
    if (!actor.isOwner) return ui.notifications.error("You do not have permission.");

    const sheet = new MobileActorSheetPF2e(actor, {});
    sheet.render(true);

    // Hide Foundry UI chrome for mobile
    document.querySelector("#sidebar")?.style.setProperty("display", "none");
    document.querySelector("#navigation")?.style.setProperty("display", "none");
    document.querySelector("#controls")?.style.setProperty("display", "none");
    document.querySelector("#players")?.style.setProperty("display", "none");
  };
});
/** Add QR button to PF2e sheet header (v13 API) */
Hooks.on("renderActorSheetPF2e", (app, html) => {
  console.log("Mike's QR | Attempting to add QR button...");

  if (!app.actor?.isOwner) return;
  if (html[0].querySelector(".mikes-qr-btn")) return;

  const header = html[0].querySelector(".window-header");
  if (!header) return;

  const closeButton = header.querySelector(".header-button.control.close");
  if (!closeButton) return;

  const qrButton = document.createElement("a");
  qrButton.className = "header-button control mikes-qr-btn";
  qrButton.innerHTML = `<i class="fas fa-qrcode"></i>`;
  qrButton.title = "Open Mobile Sheet";

  qrButton.addEventListener("click", () => {
    ui.notifications.info("QR Button clicked!");
  });

  closeButton.insertAdjacentElement("beforebegin", qrButton);
  console.log("Mike's QR | Button injected!");
});


