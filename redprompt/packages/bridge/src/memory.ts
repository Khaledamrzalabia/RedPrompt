export interface MemoryAdapter {
  isReady(): boolean;
  readI32(byteOffset: number): number;
  writeI32(byteOffset: number, value: number): void;
  readF32(byteOffset: number): number;
  writeF32(byteOffset: number, value: number): void;
}

export interface CheatAdapter {
  typeCheat(code: string): Promise<void>;
}

export interface WasmModuleLike {
  HEAP32?: Int32Array;
  HEAPF32?: Float32Array;
}

export class WasmMemoryAdapter implements MemoryAdapter {
  constructor(private readonly getModule: () => WasmModuleLike | undefined) {}

  isReady(): boolean {
    const mod = this.getModule();
    return Boolean(mod?.HEAP32 && mod?.HEAPF32);
  }

  readI32(byteOffset: number): number {
    const heap = this.getModule()?.HEAP32;
    if (!heap) throw new Error("WASM HEAP32 not ready");
    return heap[byteOffset >> 2];
  }

  writeI32(byteOffset: number, value: number): void {
    const heap = this.getModule()?.HEAP32;
    if (!heap) throw new Error("WASM HEAP32 not ready");
    heap[byteOffset >> 2] = value | 0;
  }

  readF32(byteOffset: number): number {
    const heap = this.getModule()?.HEAPF32;
    if (!heap) throw new Error("WASM HEAPF32 not ready");
    return heap[byteOffset >> 2];
  }

  writeF32(byteOffset: number, value: number): void {
    const heap = this.getModule()?.HEAPF32;
    if (!heap) throw new Error("WASM HEAPF32 not ready");
    heap[byteOffset >> 2] = value;
  }
}

export class MockMemoryAdapter implements MemoryAdapter {
  private readonly view: DataView;
  public ready = true;

  constructor(sizeBytes = 8 * 1024 * 1024) {
    this.view = new DataView(new ArrayBuffer(sizeBytes));
  }

  isReady(): boolean {
    return this.ready;
  }

  readI32(byteOffset: number): number {
    return this.view.getInt32(byteOffset, true);
  }

  writeI32(byteOffset: number, value: number): void {
    this.view.setInt32(byteOffset, value | 0, true);
  }

  readF32(byteOffset: number): number {
    return this.view.getFloat32(byteOffset, true);
  }

  writeF32(byteOffset: number, value: number): void {
    this.view.setFloat32(byteOffset, value, true);
  }
}
