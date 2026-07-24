declare module "hnswlib-node" {
  export class HierarchicalNSW {
    constructor(space: string, dim: number);
    initIndex(maxElements: number, m: number, efConstruction: number): void;
    addPoint(point: number[], label: number): void;
    searchKnn(query: number[], k: number): { neighbors: number[]; distances: number[] };
    markDelete(label: number): void;
    readIndex(path: string): void;
    writeIndex(path: string): void;
  }
}

declare module "@xenova/transformers" {
  type Pipeline = (text: string, options?: Record<string, unknown>) => Promise<{ data: Float32Array }>;
  export function pipeline(task: string, model: string): Promise<Pipeline>;
}