export interface Command<TState> {
  label: string;
  beforeState: TState;
  afterState: TState;
}

export class CommandStack<TState> {
  private undoStack: Command<TState>[] = [];
  private redoStack: Command<TState>[] = [];
  private readonly maxEntries: number;

  constructor(maxEntries = 50) {
    this.maxEntries = maxEntries;
  }

  public push(cmd: Command<TState>): void {
    this.undoStack.push(cmd);
    if (this.undoStack.length > this.maxEntries) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  public undo(): TState | null {
    const cmd = this.undoStack.pop();
    if (!cmd) return null;
    this.redoStack.push(cmd);
    return cmd.beforeState;
  }

  public redo(): TState | null {
    const cmd = this.redoStack.pop();
    if (!cmd) return null;
    this.undoStack.push(cmd);
    return cmd.afterState;
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }
}
