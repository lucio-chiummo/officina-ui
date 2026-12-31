export function transform(source: string): {
  code: string;
  packages: Set<string>;
  review: boolean;
};
