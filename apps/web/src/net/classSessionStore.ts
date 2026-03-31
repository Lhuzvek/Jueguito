import type { PlayerClassId } from "@ao-web/shared";

let classId: PlayerClassId = "warrior";
let className = "";
let canUseRanged = false;

export function setClassFromSpawn(payload: {
  classId: PlayerClassId;
  className: string;
  canUseRanged: boolean;
}): void {
  classId = payload.classId;
  className = payload.className;
  canUseRanged = payload.canUseRanged;
}

export function resetClassSession(): void {
  classId = "warrior";
  className = "";
  canUseRanged = false;
}

export function getCanUseRanged(): boolean {
  return canUseRanged;
}

export function getSessionClassMeta(): { classId: PlayerClassId; className: string; canUseRanged: boolean } {
  return { classId, className, canUseRanged };
}
