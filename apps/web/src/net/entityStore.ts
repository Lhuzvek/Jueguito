import type { GameEntity } from "./types";

export type EntityStoreListener = () => void;

class EntityStore {
  private entities = new Map<string, GameEntity>();
  private listeners = new Set<EntityStoreListener>();
  private bubbleTimers = new Map<string, ReturnType<typeof setTimeout>>();

  subscribe(fn: EntityStoreListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }

  private clearBubbleTimer(entityId: string): void {
    const t = this.bubbleTimers.get(entityId);
    if (t !== undefined) {
      clearTimeout(t);
      this.bubbleTimers.delete(entityId);
    }
  }

  clear(): void {
    for (const eid of this.bubbleTimers.keys()) this.clearBubbleTimer(eid);
    this.entities.clear();
    this.notify();
  }

  setSelf(entityId: string, name: string, position: { x: number; y: number }, heading: number, hp: number, maxHp: number): void {
    this.entities.set(entityId, { entityId, name, position, heading, isSelf: true, hp, maxHp, isDead: false, statusEffects: new Set(), killStreak: 0, xpMultiplier: 1 });
    this.notify();
  }

  addRemote(entityId: string, name: string, position: { x: number; y: number }, heading: number, hp: number, maxHp: number): void {
    this.entities.set(entityId, { entityId, name, position, heading, isSelf: false, hp, maxHp, isDead: false, statusEffects: new Set(), killStreak: 0, xpMultiplier: 1 });
    this.notify();
  }

  remove(entityId: string): void {
    this.clearBubbleTimer(entityId);
    if (this.entities.delete(entityId)) {
      this.notify();
    }
  }

  updatePosition(entityId: string, position: { x: number; y: number }, heading: number): void {
    const e = this.entities.get(entityId);
    if (!e) return;
    e.position = position;
    e.heading = heading;
    this.notify();
  }

  triggerHit(entityId: string, damage: number, kind: "melee" | "ranged" | "spell"): void {
    const e = this.entities.get(entityId);
    if (!e) return;
    e.hit = { time: performance.now(), damage, kind };
    this.notify();
  }

  updateHp(entityId: string, hp: number, maxHp: number): void {
    const e = this.entities.get(entityId);
    if (!e) return;
    e.hp = hp;
    e.maxHp = maxHp;
    this.notify();
  }

  setDead(entityId: string): void {
    const e = this.entities.get(entityId);
    if (!e) return;
    e.isDead = true;
    e.hp = 0;
    this.notify();
  }

  respawn(entityId: string, position: { x: number; y: number }, heading: number, hp: number, maxHp: number): void {
    const e = this.entities.get(entityId);
    if (!e) return;
    e.isDead = false;
    e.position = position;
    e.heading = heading;
    e.hp = hp;
    e.maxHp = maxHp;
    e.statusEffects.clear();
    this.notify();
  }

  addStatus(entityId: string, statusId: string): void {
    const e = this.entities.get(entityId);
    if (!e) return;
    e.statusEffects.add(statusId);
    this.notify();
  }

  removeStatus(entityId: string, statusId: string): void {
    const e = this.entities.get(entityId);
    if (!e) return;
    if (e.statusEffects.delete(statusId)) this.notify();
  }

  updateStats(entityId: string, killStreak: number, xpMultiplier: number): void {
    const e = this.entities.get(entityId);
    if (!e) return;
    e.killStreak = killStreak;
    e.xpMultiplier = xpMultiplier;
    this.notify();
  }

  triggerBump(entityId: string, heading: number): void {
    const e = this.entities.get(entityId);
    if (!e) return;
    e.bump = { heading, time: performance.now() };
    this.notify();
  }

  setChatBubble(entityId: string, text: string, durationMs: number): void {
    const e = this.entities.get(entityId);
    if (!e) return;

    this.clearBubbleTimer(entityId);
    e.chatBubble = { text, expiresAt: Date.now() + durationMs };
    this.notify();

    const timer = setTimeout(() => {
      this.bubbleTimers.delete(entityId);
      const ent = this.entities.get(entityId);
      if (ent && ent.chatBubble) {
        ent.chatBubble = undefined;
        this.notify();
      }
    }, durationMs);

    this.bubbleTimers.set(entityId, timer);
  }

  getAll(): GameEntity[] {
    return Array.from(this.entities.values());
  }

  get(entityId: string): GameEntity | undefined {
    return this.entities.get(entityId);
  }

  get size(): number {
    return this.entities.size;
  }
}

export const entityStore = new EntityStore();
