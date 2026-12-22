"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SortByMenuProps<Order extends string> = {
  order: Order;
  onOrderChange: (order: Order) => void;
  orderLabels: Record<Order, string>;
  // The menu lists the orders in this order.
  menuOrder: Order[];
};

/**
 * A "Sort by" menu for any page's orders. Select gets the labels as
 * `items`, so the server-rendered trigger reads the label rather than the
 * order's name. Its trigger and options are 44px tall below the medium
 * breakpoint, for a thumb.
 */
export function SortByMenu<Order extends string>({
  order,
  onOrderChange,
  orderLabels,
  menuOrder,
}: SortByMenuProps<Order>) {
  return (
    <Select
      items={orderLabels}
      value={order}
      // Base UI types a single select's pick as nullable; every option here has an order.
      onValueChange={(pickedOrder) => {
        if (pickedOrder !== null) onOrderChange(pickedOrder);
      }}
    >
      <div className="flex items-center gap-2">
        {/* The ui file's SelectLabel labels an option group; this primitive names the trigger. */}
        <SelectPrimitive.Label className="text-muted-foreground">
          Sort by
        </SelectPrimitive.Label>
        <SelectTrigger className="data-[size=default]:h-11 md:data-[size=default]:h-8">
          <SelectValue />
        </SelectTrigger>
      </div>
      <SelectContent>
        {menuOrder.map((listedOrder) => (
          <SelectItem
            key={listedOrder}
            value={listedOrder}
            className="min-h-11 md:min-h-8"
          >
            {orderLabels[listedOrder]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
