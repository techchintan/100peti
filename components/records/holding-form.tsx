"use client";

import {useState} from "react";

import {SegmentedControl} from "@/components/finance/chart-shell";
import {Amount} from "@/components/finance/page-shell";
import {Field, Textarea} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {TradingInvestment} from "@/lib/finance/types";
import {formatInrSigned} from "@/lib/format";
import {toNumber} from "@/lib/parse";
import {ASSET_TYPES, parseHoldingInput} from "@/lib/records/record-inputs";
import {cn} from "@/lib/utils";

import {RecordForm, RupeeField} from "./record-form";
import {useSave} from "./use-save";

export function HoldingForm({
  holding,
  today,
  onClose,
}: {
  holding?: TradingInvestment;
  today: string;
  onClose: () => void;
}) {
  const [assetType, setAssetType] = useState(holding?.assetType ?? "");
  const [status, setStatus] = useState(holding?.status === "sold" ? "sold" : "active");
  const [investedAmount, setInvested] = useState(holding?.investedAmount?.toString() ?? "");
  const [currentValue, setCurrent] = useState(holding?.currentValue?.toString() ?? "");
  const {formRef, errors, saving, save, clearError} = useSave({
    url: "/api/records/holdings",
    id: holding?._id,
    message: holding ? "Changes saved" : "Holding added",
    onSaved: onClose,
  });

  const invested = toNumber(investedAmount);
  const current = toNumber(currentValue);
  const gain = invested != null && current != null ? current - invested : null;

  return (
    <RecordForm
      ref={formRef}
      title={holding ? `Edit ${holding.name}` : "Add holding"}
      submitLabel={holding ? "Save changes" : "Add holding"}
      saving={saving}
      onSubmit={(data) =>
        save(parseHoldingInput({...data, assetType, status, investedAmount, currentValue}, today))
      }
      onCancel={onClose}
    >
      <Field label="Name or symbol" error={errors.name}>
        {(props) => (
          <Input
            {...props}
            name="name"
            autoComplete="off"
            autoFocus={!holding}
            maxLength={120}
            defaultValue={holding?.name}
            onChange={() => clearError("name")}
          />
        )}
      </Field>

      <div className="grid grid-cols-2 items-start gap-4">
        <RupeeField
          label="Invested (₹)"
          value={investedAmount}
          error={errors.investedAmount}
          onChange={(next) => {
            setInvested(next);
            clearError("investedAmount");
          }}
        />
        <RupeeField
          label={status === "sold" ? "Sold for (₹)" : "Worth now (₹)"}
          value={currentValue}
          error={errors.currentValue}
          autoFocus={Boolean(holding)}
          onChange={(next) => {
            setCurrent(next);
            clearError("currentValue");
          }}
          hint={
            gain != null ? (
              <Amount className={cn("block font-medium", gain < 0 ? "text-out" : "text-in")}>
                {formatInrSigned(gain)}
              </Amount>
            ) : null
          }
        />
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-medium">Status</p>
        <SegmentedControl
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            {value: "active", label: "Active"},
            {value: "sold", label: "Sold or closed"},
          ]}
          className="w-fit"
        />
        {status === "sold" ? (
          <p className="text-muted-foreground text-sm">
            Leaves your trading total and net worth. Add the money to Rokda if it came home as cash.
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-2 items-start gap-4">
        <Field label="Kind">
          {(props) => (
            <Select value={assetType} onValueChange={setAssetType}>
              <SelectTrigger {...props} className="h-10! w-full text-base">
                <SelectValue placeholder="Choose" />
              </SelectTrigger>
              <SelectContent>
                {ASSET_TYPES.map(({value, label}) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
        <Field label="Platform or broker">
          {(props) => (
            <Input
              {...props}
              name="platform"
              autoComplete="off"
              maxLength={120}
              defaultValue={holding?.platform ?? ""}
            />
          )}
        </Field>
        <Field label="Bought on" error={errors.purchaseDate}>
          {(props) => (
            <Input
              {...props}
              name="purchaseDate"
              type="date"
              max={today}
              defaultValue={holding?.purchaseDate ?? ""}
              onChange={() => clearError("purchaseDate")}
            />
          )}
        </Field>
      </div>

      <Field label="Notes">
        {(props) => (
          <Textarea
            {...props}
            name="notes"
            rows={2}
            maxLength={1000}
            defaultValue={holding?.notes ?? ""}
          />
        )}
      </Field>
    </RecordForm>
  );
}
