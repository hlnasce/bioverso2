/* BIOVERSO Interaction Manager — estado único para entradas presentes e futuras. */
export class InteractionManager {
  constructor({ capture, restore, onChange = () => {}, maxHistory = 40 }) {
    this.capture = capture;
    this.restore = restore;
    this.onChange = onChange;
    this.maxHistory = maxHistory;
    this.undoStack = [];
    this.redoStack = [];
    this.transaction = null;
    this.sequence = 0;
  }

  begin(label) {
    if (!this.transaction) this.transaction = { label, before: this.capture(), sequence: ++this.sequence };
    return this.transaction.sequence;
  }

  commit() {
    if (!this.transaction) return false;
    const entry = { ...this.transaction, after: this.capture() };
    this.transaction = null;
    if (JSON.stringify(entry.before) !== JSON.stringify(entry.after)) {
      this.undoStack.push(entry);
      if (this.undoStack.length > this.maxHistory) this.undoStack.shift();
      this.redoStack.length = 0;
      this.onChange(this.getHistoryState());
      return true;
    }
    this.onChange(this.getHistoryState());
    return false;
  }

  cancel() {
    if (!this.transaction) return false;
    const entry = this.transaction;
    this.transaction = null;
    this.restore(entry.before);
    this.onChange(this.getHistoryState());
    return true;
  }

  run(label, operation) {
    this.begin(label);
    try {
      const result = operation();
      this.commit();
      return result;
    } catch (error) {
      this.cancel();
      throw error;
    }
  }

  undo() {
    if (this.transaction) this.commit();
    const entry = this.undoStack.pop();
    if (!entry) return false;
    this.restore(entry.before);
    this.redoStack.push(entry);
    this.onChange(this.getHistoryState());
    return true;
  }

  redo() {
    if (this.transaction) this.commit();
    const entry = this.redoStack.pop();
    if (!entry) return false;
    this.restore(entry.after);
    this.undoStack.push(entry);
    this.onChange(this.getHistoryState());
    return true;
  }

  getHistoryState() {
    return {
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
      lastAction: this.undoStack.at(-1)?.label || null,
      nextAction: this.redoStack.at(-1)?.label || null,
      count: this.undoStack.length,
      recent: this.undoStack.slice(-6).reverse().map(({ label }) => label),
    };
  }
}
