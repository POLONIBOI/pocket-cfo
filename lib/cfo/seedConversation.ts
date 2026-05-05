// Demo-only chat conversation for the Pocket CFO drawer.
// Hard-coded, no API. Apply on the proposal actually wires through the store.

export type ChatRole = "user" | "assistant";

export interface ProductProposal {
  type: "add_product";
  name: string;
  category: string;
  description: string;
  materialsCost: number;
  labourMinutes: number;
  hourlyRate: number;
  packagingCost: number;
  retailPrice: number;
}

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  proposal?: ProductProposal;
  /** Set to the created product id once the user clicks Apply. */
  appliedProductId?: string;
  /** Set if user clicks Skip. */
  skipped?: boolean;
}

export const SEED_CONVERSATION: ChatMessage[] = [
  {
    id: "seed-1",
    role: "user",
    content:
      "Add a new product called Lavender soap — 100g. Materials R45, 12 minutes labour, R8 packaging, retail R120.",
  },
  {
    id: "seed-2",
    role: "assistant",
    content:
      "Cost works out to **R83** per unit:\n• Materials R45\n• Labour R30 (12 min × R150/h)\n• Packaging R8\n\nAt R120 retail that's **R37 profit per unit** — a **30.8% gross margin**, which is healthy for makers.\n\nWant me to save it?",
    proposal: {
      type: "add_product",
      name: "Lavender soap — 100g",
      category: "Home & Body",
      description: "Lavender + shea butter cold-process soap, 100g bar.",
      materialsCost: 45,
      labourMinutes: 12,
      hourlyRate: 150,
      packagingCost: 8,
      retailPrice: 120,
    },
  },
];
