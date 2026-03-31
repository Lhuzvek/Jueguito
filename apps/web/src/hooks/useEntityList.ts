import { useCallback, useEffect, useState } from "react";
import { entityStore } from "../net/entityStore";
import type { GameEntity } from "../net/types";

export function useEntityList(): GameEntity[] {
  const [entities, setEntities] = useState<GameEntity[]>([]);

  const sync = useCallback(() => {
    setEntities(entityStore.getAll());
  }, []);

  useEffect(() => {
    sync();
    return entityStore.subscribe(sync);
  }, [sync]);

  return entities;
}
