import {groq} from "next-sanity";

import {GROQ_CASH_NOTE_QUANTITY} from "@/lib/finance/cash-notes";
import {
  GROQ_ACTIVE_LENT,
  GROQ_CASH,
  GROQ_REGULAR_EXPENSE,
  GROQ_REGULAR_INCOME,
} from "@/lib/finance/portfolio";

export const SETTINGS = groq`*[_type == "settings"][0]`;

export const DASHBOARD_TOTALS = groq`{
  "income": math::sum(*[${GROQ_REGULAR_INCOME}].transactionAmount),
  "expense": math::sum(*[${GROQ_REGULAR_EXPENSE}].transactionAmount),
  "lentMoney": math::sum(*[${GROQ_ACTIVE_LENT}].transactionAmount),
  "cash": ${GROQ_CASH}
}`;

export const PORTFOLIO_SUMMARY = groq`{
  "cash": ${GROQ_CASH},
  "notesValue": math::sum(*[_type == "cashNotes"]{"v": denomination * ${GROQ_CASH_NOTE_QUANTITY}}.v),
  "notesCount": count(*[_type == "cashNotes"]),
  "notesBundles100": math::sum(*[_type == "cashNotes"]{"n": coalesce(bundles100, bundles, 0)}.n),
  "notesBundles50": math::sum(*[_type == "cashNotes"]{"n": coalesce(bundles50, 0)}.n),
  "tradingValue": math::sum(*[_type == "tradingInvestment" && status == "active"].currentValue),
  "tradingInvested": math::sum(*[_type == "tradingInvestment" && status == "active"].investedAmount),
  "tradingCount": count(*[_type == "tradingInvestment" && status == "active"])
}`;

export const ROKDA_TRANSACTIONS = groq`*[_type == "transactions" && ($type == "all" || transactionType == $type)] | order(transactionDate desc, _createdAt desc) {
    ...,
    _id,
    borrower->{
        _id,
        name,
    },
    sender->{
        _id,
        name,
    },
    receiver->{
        _id,
        name,
    },
}`;

export const CASH_NOTES = groq`*[_type == "cashNotes"] | order(denomination desc) {
  _id,
  denomination,
  bundles100,
  bundles50,
  looseNotes,
  lastCounted,
  notes,
  "bundles100Count": coalesce(bundles100, bundles, 0),
  "quantity": ${GROQ_CASH_NOTE_QUANTITY},
  "totalValue": denomination * ${GROQ_CASH_NOTE_QUANTITY}
}`;

export const TRADING_INVESTMENTS = groq`*[_type == "tradingInvestment"] | order(currentValue desc) {
  _id,
  name,
  platform,
  assetType,
  status,
  purchaseDate,
  investedAmount,
  currentValue,
  notes,
  "gainLoss": currentValue - investedAmount
}`;

/** Never selects an invoice's decryption key. That stays on the server. */
export const GOLD_WEALTH = groq`*[_type == "goldWealth"] | order(purchaseDate desc, _createdAt desc) {
  _id,
  "itemName": coalesce(itemName, "Gold item"),
  "goldType": coalesce(goldType, "ornament"),
  category,
  "weightGrams": coalesce(weightGrams, 0),
  "purity": coalesce(purity, "24k"),
  purchaseDate,
  "purchasePrice": coalesce(purchasePrice, 0),
  makingCharges,
  valueOverride,
  seller,
  owner,
  location,
  huid,
  notes,
  "invoices": coalesce(invoices[defined(file.asset)]{
    "key": _key,
    "name": coalesce(name, "Invoice"),
    "contentType": coalesce(contentType, "application/octet-stream"),
    "size": coalesce(size, 0),
    uploadedAt
  }, [])
}`;

export const GOLD_SETTINGS = groq`*[_type == "goldSettings"][0]{
  ratePer10g,
  rateDate,
  tolaStandard
}`;

export const NOTES = groq`*[_type == "note"] | order(_createdAt desc) {
  _id,
  _createdAt,
  _updatedAt,
  "title": coalesce(title, "Untitled note"),
  details,
  amount,
  "isDone": coalesce(isDone, false),
  doneAt,
  statusChangedAt,
  contentEditedAt
}`;

/** Names for the entry form's From, To and Lent to. */
export const PEOPLE_OPTIONS = groq`*[_type == "intermediaries"] | order(lower(name) asc) {
  _id,
  "name": coalesce(name, "Unnamed")
}`;

export const PEOPLE_PAGE = groq`*[_type == "intermediaries"] | order(lower(name) asc) {
  _id,
  "name": coalesce(name, "Unnamed"),
  relationship,
  mobileNumber,
  bankName,
  accountNumber,
  ifscCode,
  swiftCode,
  bankLocation,
  "entryCount": count(*[_type == "transactions" && references(^._id)]),
  "lentMoney": math::sum(*[${GROQ_ACTIVE_LENT} && borrower._ref == ^._id].transactionAmount)
}`;

/** One request per page: each trip to Sanity costs more than the query itself. */
export const HOME_PAGE = groq`{
  "transactions": ${ROKDA_TRANSACTIONS},
  "people": ${PEOPLE_OPTIONS},
  "totals": ${DASHBOARD_TOTALS},
  "portfolio": ${PORTFOLIO_SUMMARY},
  "cashNotes": ${CASH_NOTES},
  "gold": ${GOLD_WEALTH},
  "goldSettings": ${GOLD_SETTINGS},
  "notes": ${NOTES},
  "history": *[_type == "netWorthMonth"] | order(month asc) {
    month, total, cash, notes, trading, gold, lent
  },
  "exposedRecords": count(*[_type in $privateTypes && !(_id in path("vault.**"))])
}`;

export const ROKDA_PAGE = groq`{
  "transactions": ${ROKDA_TRANSACTIONS},
  "people": ${PEOPLE_OPTIONS},
  "totals": ${DASHBOARD_TOTALS}
}`;

export const NEW_NOTES_PAGE = groq`{
  "cashNotes": ${CASH_NOTES},
  "portfolio": ${PORTFOLIO_SUMMARY}
}`;

export const TRADING_PAGE = groq`{
  "holdings": ${TRADING_INVESTMENTS},
  "portfolio": ${PORTFOLIO_SUMMARY}
}`;

export const GOLD_PAGE = groq`{
  "gold": ${GOLD_WEALTH},
  "goldSettings": ${GOLD_SETTINGS}
}`;
