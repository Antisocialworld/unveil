export type SaveHistoryTransition = {
  optimisticValue: boolean;
  rollbackValue: boolean;
};

export const startSaveHistoryToggle = (current: boolean, next: boolean): SaveHistoryTransition => ({
  optimisticValue: next,
  rollbackValue: current,
});
