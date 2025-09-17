export enum HalalStatus {
  HALAL = 'HALAL',
  HARAM = 'HARAM',
  DOUBTFUL = 'DOUBTFUL',
}

export interface GroundingChunk {
  web: {
    uri: string;
    title: string;
  };
}

export interface AnalysisResult {
  determination: HalalStatus;
  reason: string;
  ingredients: string[];
  groundingChunks?: GroundingChunk[];
}
