/**
 * The Orion Nebula (M42) for the "experiments" stop, in units of its radius: a star-forming
 * region rather than a galaxy. Hot young stars of the Trapezium light the gas around them:
 * a blue-green core (doubly ionised oxygen), two great wings of glowing hydrogen sweeping out
 * from it, the Dark Bay of dust biting in towards the core, and the small round M43 beside it,
 * cut off by a lane of dust. The wings follow `galaxyPoint('experiments', …)`, the curve the
 * experiments ride, so every experiment sits on a ridge where stars are being born.
 */

import { galaxyPoint } from '../galaxy';
import { DUST, mixRgb, type ParticleBuilder, type Random, type Rgb, STAR } from './particles';

export interface NebulaBrush {
  light: ParticleBuilder;
  dust: ParticleBuilder;
  random: Random;
}

type Vec3 = readonly [number, number, number];

/** Where the Trapezium sits, a little off the middle, as in photographs of M42. */
const TRAPEZIUM: Vec3 = [0.04, 0, 0.02];
/** M43, the small round nebula beside M42, and the dark lane between them. */
const M43: Vec3 = [0.02, 0.02, 0.62];

/** `count` particles in a gaussian puff around `at`, each looked up by `look`. */
function puff(brush: NebulaBrush, count: number, at: Vec3, spread: Vec3, look: (random: Random) => [Rgb, number, number]) {
  const { random } = brush;
  for (let index = 0; index < count; index++) {
    const [color, brightness, size] = look(random);
    brush.light.add(
      at[0] + random.normal() * spread[0],
      at[1] + random.normal() * spread[1],
      at[2] + random.normal() * spread[2],
      color,
      brightness,
      size,
    );
  }
}

/** A point on wing `arm` at `t`, pushed `offset` off the ridge (outwards) and `along` it. */
function onWing(arm: number, t: number, offset: number, along: number): [number, number] {
  const [x, z] = galaxyPoint('experiments', arm, t);
  const radius = Math.hypot(x, z) || 1;
  const ux = x / radius;
  const uz = z / radius;
  return [x + ux * offset - uz * along, z + uz * offset + ux * along];
}

export function orion(brush: NebulaBrush, n: number) {
  const { random } = brush;
  const oxygen = mixRgb(STAR.teal, STAR.white, 0.35);

  // The Trapezium and the young cluster around it: a few blazing stars, many faint ones.
  for (const [dx, dz] of [
    [0, 0],
    [0.012, 0.006],
    [-0.006, 0.011],
    [0.009, -0.008],
  ] as const) {
    puff(brush, 60, [TRAPEZIUM[0] + dx, 0, TRAPEZIUM[2] + dz], [0.0015, 0.0015, 0.0015], () => [STAR.hot, 0.9, 0.007]);
  }
  for (let index = 0; index < n * 0.06; index++) {
    const radius = random.exponential(0.12);
    if (radius > 0.7) continue;
    const angle = random.between(0, Math.PI * 2);
    const look = random.next() < 0.3 ? STAR.hot : mixRgb(STAR.young, STAR.white, random.next());
    brush.light.add(
      TRAPEZIUM[0] + radius * Math.cos(angle),
      random.normal() * 0.08,
      TRAPEZIUM[2] + radius * Math.sin(angle),
      look,
      random.between(0.08, 0.22),
      0.006,
    );
  }

  // The core: the brightest gas, blue-green from oxygen, fading to white at its heart.
  puff(brush, n * 0.05, TRAPEZIUM, [0.09, 0.05, 0.08], (r) => [
    mixRgb(oxygen, STAR.white, r.next() * 0.5),
    0.05,
    r.between(0.006, 0.012),
  ]);
  puff(brush, n * 0.006, TRAPEZIUM, [0.12, 0.07, 0.11], (r) => [
    mixRgb(oxygen, STAR.young, r.next() * 0.4),
    0.02,
    r.between(0.05, 0.1),
  ]);

  // The body: the luminous fan of gas between the wings, blue-green near the Trapezium and
  // turning rose, then deep red, towards its edges.
  for (let index = 0; index < n * 0.22; index++) {
    const x = TRAPEZIUM[0] + random.normal() * 0.34;
    const z = -0.16 + random.normal() * 0.26;
    const reach = Math.hypot(x - TRAPEZIUM[0], (z - TRAPEZIUM[2]) * 1.2);
    if (reach > 0.95 || random.next() < reach * 0.6) continue;
    const color =
      reach < 0.14
        ? mixRgb(oxygen, STAR.white, random.next() * 0.4)
        : reach < 0.3
          ? mixRgb(oxygen, STAR.rose, (reach - 0.14) / 0.16)
          : mixRgb(STAR.rose, STAR.hydrogen, Math.min(1, (reach - 0.3) / 0.3));
    brush.light.add(x, random.normal() * 0.05, z, color, 0.021 * (1.15 - reach), random.between(0.02, 0.034));
  }

  // The wings: hydrogen glowing red and rose, thin bright filaments along each ridge and a
  // wide soft veil around it, both thickening and fading towards the tips.
  for (let index = 0; index < n * 0.26; index++) {
    const arm = index % 2;
    const t = Math.min(1.1, random.exponential(0.42));
    const width = 0.03 + 0.12 * t;
    const [x, z] = onWing(arm, t, random.normal() * width, random.normal() * width * 0.4);
    const fade = 1.25 - 0.7 * Math.min(1, t);
    const color = mixRgb(STAR.hydrogen, random.next() < 0.3 ? oxygen : STAR.rose, random.next() * (t < 0.25 ? 0.7 : 0.35));
    brush.light.add(x, random.normal() * (0.03 + 0.06 * t), z, color, 0.06 * fade, random.between(0.005, 0.009));
  }
  for (let index = 0; index < n * 0.07; index++) {
    const arm = index % 2;
    const t = random.next() * 1.05;
    const width = 0.06 + 0.16 * t;
    const [x, z] = onWing(arm, t, random.normal() * width, random.normal() * width * 0.6);
    const tint = mixRgb(STAR.hydrogen, STAR.violet, random.next() * 0.35);
    brush.light.add(x, random.normal() * 0.06, z, tint, 0.012 * (1.2 - 0.6 * t), random.between(0.02, 0.04));
  }
  // Filaments: short, thin, brighter streaks curling through each wing, the texture of the gas.
  for (let index = 0; index < 140; index++) {
    const arm = index % 2;
    const t0 = random.between(0.02, 0.95);
    const off = random.normal() * (0.03 + 0.1 * t0);
    const bend = random.normal() * 0.08;
    const length = random.between(0.08, 0.22);
    const color = mixRgb(STAR.hydrogen, random.next() < 0.25 ? oxygen : STAR.rose, random.next() * 0.5);
    const count = 50 + Math.floor(random.next() * 70);
    for (let step = 0; step < count; step++) {
      const u = step / count;
      const [x, z] = onWing(arm, t0 + u * length, off + bend * u * u + random.normal() * 0.006, random.normal() * 0.006);
      brush.light.add(x, random.normal() * 0.02, z, color, 0.09 * (1.1 - 0.6 * t0), 0.0055);
    }
  }

  // Wisps between and beyond the wings, so the cloud has no hard outline.
  for (let index = 0; index < n * 0.08; index++) {
    const radius = 0.15 + random.exponential(0.3);
    if (radius > 1) continue;
    const angle = random.between(0, Math.PI * 2);
    const color = mixRgb(STAR.hydrogen, STAR.rose, random.next());
    brush.light.add(radius * Math.cos(angle), random.normal() * 0.08, radius * Math.sin(angle), color, 0.025, 0.006);
  }

  // Protostars still wrapped in their cocoons, scattered along the ridges.
  for (let index = 0; index < 36; index++) {
    const [x, z] = onWing(index % 2, random.between(0.08, 0.95), random.normal() * 0.03, 0);
    puff(brush, 18, [x, 0, z], [0.006, 0.004, 0.006], (r) => [mixRgb(STAR.warm, STAR.rose, r.next()), 0.3, 0.0055]);
  }

  // M43: a small round glow around its own star, the dark lane setting it apart from M42.
  puff(brush, 120, M43, [0.004, 0.004, 0.004], () => [STAR.white, 0.6, 0.006]);
  puff(brush, n * 0.04, M43, [0.1, 0.05, 0.09], (r) => [mixRgb(STAR.hydrogen, STAR.rose, r.next() * 0.5), 0.05, 0.007]);
  puff(brush, n * 0.004, M43, [0.12, 0.06, 0.11], (r) => [STAR.hydrogen, 0.014, r.between(0.08, 0.14)]);

  // The Dark Bay: dust biting into the bright gas from one side, nearly reaching the core,
  // and the lane between M42 and M43.
  for (let index = 0; index < n * 0.03; index++) {
    const s = random.next();
    const x = -0.05 - 0.16 * s + random.normal() * (0.025 + 0.05 * s);
    const z = 0.1 + 0.32 * s + random.normal() * (0.02 + 0.05 * s);
    brush.dust.add(x, random.normal() * 0.04, z, DUST, random.between(0.08, 0.2), random.between(0.03, 0.07));
  }
  for (let index = 0; index < n * 0.02; index++) {
    const x = random.between(-0.45, 0.45);
    const z = 0.44 + 0.08 * Math.sin(x * 5) + random.normal() * 0.03;
    brush.dust.add(x, random.normal() * 0.04, z, DUST, random.between(0.06, 0.16), random.between(0.03, 0.06));
  }
}
