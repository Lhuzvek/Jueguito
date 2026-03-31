type ManaListener = () => void;

class ManaStore {
  private _mana = 0;
  private _maxMana = 0;
  private listeners = new Set<ManaListener>();

  get mana(): number {
    return this._mana;
  }

  get maxMana(): number {
    return this._maxMana;
  }

  set(mana: number, maxMana: number): void {
    this._mana = mana;
    this._maxMana = maxMana;
    this.notify();
  }

  reset(): void {
    this._mana = 0;
    this._maxMana = 0;
    this.notify();
  }

  subscribe(fn: ManaListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }
}

export const manaStore = new ManaStore();
