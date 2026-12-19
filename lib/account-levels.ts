export type AccountLevel = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  color: string;
  max_balance: number | string;
  is_active: number;
  sort_order: number;
  is_current?: number;
};

export type AccountLevelResponse = {
  success: boolean;
  current_level: AccountLevel | null;
  levels: AccountLevel[];
};

export function levelMoney(value: number | string | null | undefined): string {
  return Number(value ?? 0).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
