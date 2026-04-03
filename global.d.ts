interface Window {
  aistudio?: {
    hasSelectedApiKey?: () => boolean;
    openSelectKey?: () => Promise<void>;
  };
}
