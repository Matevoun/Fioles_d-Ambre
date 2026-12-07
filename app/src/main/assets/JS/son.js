/*
 * Les Fioles d'Ambre
 * Sons synthetises. Pas de fichier audio a telecharger.
 * L'accueil a une nappe de laboratoire. Elle s'arrete hors de l'accueil.
 * ©2026, Mathieu CHARREYRE pour WDA & Ambre.
 * Avant une modification : Lire JS/doctrine.js
 *
 * Ce fichier est fait pour etre lu. Les autres, dans le meme dossier JS :
 *    badge.js  : Le badge Play
 *    dessin.js : Les fioles
 *  doctrine.js : Les regles de codage
 *      jeu.js  : La partie
 *    regle.js  : Les regles
 *    son.js    : Les sons
 *    textes.js : Les textes
 * Les images sont dans Picts. La feuille est CSS/fioles.css.
 */

// Prepare le son. pour, select, deny, cork, win.
function createMixer() {
  let ctx = null;
  let master = null;
  let pourBuf = null;
  let muted = false;
  let labOn = false;
  let labTimer = 0;
  let labNodes = null;
  const bowl = [293.66, 349.23, 440, 523.25, 659.25];
  // Cree le moteur audio au premier besoin, et le bruit du versement.
  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    const frames = Math.floor(ctx.sampleRate * 0.38);
    pourBuf = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = pourBuf.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      const env = Math.sin(i / frames * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
  }
  // Reveille le moteur s'il dort, et rend le volume general.
  function bus() {
    ensure();
    if (ctx && ctx.state === "suspended") void ctx.resume();
    return { ctx, master };
  }
  // Joue une note courte.
  function tone(freq, dur, type, gain) {
    if (muted) return;
    const { ctx: ac, master: out } = bus();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(1e-4, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(1e-4, ac.currentTime + dur);
    osc.connect(g);
    g.connect(out);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  }
  // Eteint la nappe de l'accueil.
  function stopLab() {
    labWanted = false;
    if (labTimer) {
      window.clearInterval(labTimer);
      labTimer = 0;
    }
    labOn = false;
    if (!labNodes || !ctx) {
      labNodes = null;
      return;
    }
    const nodes = labNodes;
    labNodes = null;
    const t = ctx.currentTime;
    nodes.gain.gain.cancelScheduledValues(t);
    nodes.gain.gain.setValueAtTime(Math.max(nodes.gain.gain.value, 1e-4), t);
    nodes.gain.gain.linearRampToValueAtTime(1e-4, t + 0.45);
    for (const osc of nodes.oscs) osc.stop(t + 0.5);
    nodes.lfo.stop(t + 0.5);
  }
  // Une note de verre, longue et faible.
  function glass(freq) {
    if (muted || !ctx) return;
    const { master: out } = bus();
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    filter.type = "lowpass";
    filter.frequency.value = 1400;
    g.gain.setValueAtTime(1e-4, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.08);
    g.gain.exponentialRampToValueAtTime(1e-4, ctx.currentTime + 2.6);
    osc.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start();
    osc.stop(ctx.currentTime + 2.7);
  }
  let labWanted = false;
  // Demande la nappe. Attend que le navigateur autorise le son.
  function startLab() {
    if (muted) return;
    labWanted = true;
    const { ctx: ac, master: out } = bus();
    if (ac.state === "suspended") {
      void ac.resume().then(() => {
        if (labWanted && !labOn) armLab(ac, out);
      });
      return;
    }
    if (!labOn) armLab(ac, out);
  }
  // Lance vraiment la nappe : Basses, souffle, et notes de verre.
  function armLab(ac, out) {
    if (labOn || muted || !labWanted) return;
    const gain = ac.createGain();
    gain.gain.value = 0.2;
    gain.connect(out);
    const oscs = [];
    // Une basse tenue de la nappe.
    function drone(freq, vol) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      g.gain.value = vol;
      osc.connect(g);
      g.connect(gain);
      osc.start();
      oscs.push(osc);
    }
    drone(110, 0.34);
    drone(164.81, 0.14);
    drone(220, 0.05);
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 0.06;
    lfoGain.gain.value = 0.04;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
    labNodes = { oscs, lfo, gain };
    labOn = true;
    let step = 0;
    labTimer = window.setInterval(() => {
      if (!labOn || muted) return;
      if (step % 3 === 2) {
        step += 1;
        return;
      }
      glass(bowl[step % bowl.length]);
      step += 1;
    }, 3400);
  }
  return {
    // Autorise le son apres un toucher. Un navigateur l'exige.
    unlock() {
      const { ctx: ac } = bus();
      if (ac.state === "suspended") void ac.resume();
    },
    // Coupe ou retablit tout le son, nappe comprise.
    setMuted(next) {
      muted = next;
      if (master) master.gain.setTargetAtTime(next ? 0 : 0.8, master.context.currentTime, 0.02);
      if (next) stopLab();
    },
    // Allume ou eteint la nappe de l'accueil.
    lab(on) {
      if (on && !muted) startLab();
      else stopLab();
    },
    // Dit si la nappe joue encore.
    labOn() {
      return labOn;
    },
    // Le bruit du liquide qui passe.
    pour() {
      if (muted || !pourBuf) {
        if (!muted) bus();
        if (muted || !pourBuf) return;
      }
      const { ctx: ac, master: out } = bus();
      const src = ac.createBufferSource();
      src.buffer = pourBuf;
      src.playbackRate.value = 0.75 + Math.random() * 0.2;
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 380;
      const g = ac.createGain();
      g.gain.value = 0.45;
      src.connect(filter);
      filter.connect(g);
      g.connect(out);
      src.start();
    },
    // Le petit son d'une fiole choisie.
    select() {
      tone(540, 0.07, "sine", 0.08);
    },
    // Le son d'un versement refuse.
    deny() {
      tone(130, 0.14, "triangle", 0.07);
    },
    // Le son du bouchon qui se pose.
    cork() {
      tone(220, 0.09, "square", 0.04);
    },
    // Les trois notes de la victoire.
    win() {
      tone(392, 0.4, "sine", 0.08);
      window.setTimeout(() => tone(494, 0.4, "sine", 0.08), 120);
      window.setTimeout(() => tone(587, 0.55, "sine", 0.09), 240);
    }
  };
}
export {
  createMixer
};