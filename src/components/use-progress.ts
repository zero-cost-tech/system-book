import { createSignal, onSettled } from 'solid-js';
import { subscribe, type Snapshot } from '../storage/repository';

export function useProgress(visit?: () => void) {
  const [data, setData] = createSignal<Snapshot>();
  onSettled(() => {
    let visited = false;
    return subscribe(next => {
      setData(next);
      if (next.ready && !visited) {
        visited = true;
        visit?.();
      }
    });
  });
  return data;
}
