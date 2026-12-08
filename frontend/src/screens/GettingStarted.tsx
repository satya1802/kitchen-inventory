import * as React from "react";

import { Button, Card, CardContent, CardHeader, CardTitle } from "@/lib/ui";
import { useNavigate } from "@/lib/navigate";

const CARDS = [
  {
    testId: "add-an-item-card",
    title: "Add an item",
    body: "On My kitchen, tap Add item, type a name, add an optional note or category, then save.",
  },
  {
    testId: "view-your-list-card",
    title: "View your list",
    body: "My kitchen shows every item you have saved, with its note or category underneath the name.",
  },
  {
    testId: "edit-an-item-card",
    title: "Edit an item",
    body: "Tap any item to change its name or note. A name is always required; the note can be left empty.",
  },
  {
    testId: "remove-an-item-card",
    title: "Remove an item",
    body: "Open an item and choose Remove item, then confirm. Cancel instead and the item stays unchanged.",
  },
];

// Getting started (US-011): short guidance for a new user on adding, viewing,
// editing and removing items (AC-029). My kitchen links here for a brand-new,
// empty inventory (AC-030); this screen links back to My kitchen.
export default function Screen() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full bg-white px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-3xl">
        <h1
          data-testid="getting-started-title"
          className="text-[28px] font-bold tracking-tight sm:text-[32px]"
        >
          Getting started
        </h1>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {CARDS.map((card) => (
            <Card key={card.testId} data-testid={card.testId}>
              <CardHeader>
                <CardTitle>{card.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">{card.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8">
          <Button
            type="button"
            data-testid="go-to-my-kitchen-btn"
            onClick={() => navigate("inventory")}
          >
            Go to my kitchen
          </Button>
        </div>
      </div>
    </div>
  );
}
