import { useCallback, useEffect, useState } from "react";
import { chatStore, type ChatEntry } from "../net/chatStore";

export function useChatMessages(): readonly ChatEntry[] {
  const [msgs, setMsgs] = useState<readonly ChatEntry[]>([]);

  const sync = useCallback(() => setMsgs(chatStore.getAll()), []);

  useEffect(() => {
    sync();
    return chatStore.subscribe(sync);
  }, [sync]);

  return msgs;
}
