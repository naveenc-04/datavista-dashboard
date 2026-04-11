export type Row = Record<string, any>;

export type Dataset = {
  id: string;
  name: string;
  rows: Row[];
  columns: string[];
};

export type FilterOperator = "gt" | "lt" | "gte" | "lte" | "eq" | "ne" | "contains";

export type Filter = {
  id: string;
  column: string;
  operator: FilterOperator;
  value: string;
};

export type SavedFilter = {
  id: string;
  name: string;
  datasetId: string;
  filters: Filter[];
};