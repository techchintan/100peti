"use client";

import "@fontsource-variable/anek-gujarati/standard.css";

import type {ReactNode} from "react";
import {Spinner} from "@sanity/ui";
import {NotebookPen, ShieldCheck} from "lucide-react";
import {IntentLink, useRouter} from "sanity/router";

import {entryKind, entryParties, isMoneyIn} from "@/lib/finance/portfolio";
import {formatDate, formatInr, formatInrSigned} from "@/lib/format";
import {PrivacyCard} from "@/sanity/private/PrivacyCard";

import {ENTRY_TEMPLATES, KINDS, type NewEntryKind} from "../kinds";
import {
  useOverview,
  type Overview as OverviewData,
  type OverviewDraft,
  type OverviewEntry,
} from "./data";
import styles from "./overview.module.css";

const NEW_ENTRIES: {kind: NewEntryKind; label: string}[] = [
  {kind: "income", label: "Income"},
  {kind: "expense", label: "Expense"},
  {kind: "lent", label: "Lent money"},
];

const DRAFT_LABELS: Record<string, string> = {
  transactions: "Entry",
  intermediaries: "Person",
  cashNotes: "New notes count",
  tradingInvestment: "Trading holding",
  goldWealth: "Gold item",
  note: "Note",
};

/** Days before a figure typed in by hand is worth checking again. */
const STALE_DAYS = {notes: 60, trading: 30, gold: 30};

function isOlderThan(date: string | null, days: number) {
  return date != null && Date.now() - new Date(date).getTime() > days * 86_400_000;
}

function StudioPath({
  path,
  className,
  children,
}: {
  path: string;
  className: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const href = `/studio/structure/${path}`;
  return (
    <a
      className={className}
      href={href}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        router.navigateUrl({path: href});
      }}
    >
      {children}
    </a>
  );
}

function EntryRow({entry}: {entry: OverviewEntry}) {
  const kind = entryKind(entry);
  const {className, label} = KINDS[kind];
  const amount = entry.transactionAmount;
  return (
    <li>
      <IntentLink
        className={styles.item}
        intent="edit"
        params={{id: entry._id, type: "transactions"}}
      >
        <span className={styles.itemTitle}>{entry.transactionDescription?.trim() || label}</span>
        <span className={`${styles.amount} ${className}`}>
          {formatInrSigned(isMoneyIn(kind) ? amount : -amount)}
        </span>
        <span className={styles.meta}>
          {[formatDate(entry.transactionDate), entryParties(entry)].filter(Boolean).join(", ")}
        </span>
      </IntentLink>
    </li>
  );
}

function DraftRow({draft}: {draft: OverviewDraft}) {
  return (
    <li>
      <IntentLink
        className={styles.item}
        intent="edit"
        params={{id: draft._id.replace(/^drafts\./, ""), type: draft._type}}
      >
        <span className={styles.itemTitle}>
          {draft.label?.trim() || DRAFT_LABELS[draft._type] || "Untitled"}
        </span>
        <span className={styles.amount}>{draft.amount ? formatInr(draft.amount) : ""}</span>
        <span className={styles.meta}>Not published, so it isn&apos;t counted yet</span>
      </IntentLink>
    </li>
  );
}

function getReminders(overview: OverviewData) {
  const reminders: {path: string; title: string; detail: string}[] = [];
  if (isOlderThan(overview.oldestCount, STALE_DAYS.notes)) {
    reminders.push({
      path: "cashNotes",
      title: "Count the new notes again",
      detail: `Last counted ${formatDate(overview.oldestCount)}`,
    });
  }
  if (isOlderThan(overview.tradingUpdated, STALE_DAYS.trading)) {
    reminders.push({
      path: "tradingInvestment",
      title: "Update what trading is worth",
      detail: `Last changed ${formatDate(overview.tradingUpdated)}`,
    });
  }
  if (overview.goldCount > 0 && !overview.goldRateDate) {
    reminders.push({
      path: "goldRate",
      title: "Set the gold rate",
      detail: "Gold is counted at cost",
    });
  } else if (overview.goldCount > 0 && isOlderThan(overview.goldRateDate, STALE_DAYS.gold)) {
    reminders.push({
      path: "goldRate",
      title: "Update the gold rate",
      detail: `Set for ${formatDate(overview.goldRateDate)}`,
    });
  }
  return reminders;
}

export function Overview() {
  const {overview, failed, reload} = useOverview();
  const reminders = overview ? getReminders(overview) : [];
  const needsLook = overview ? overview.drafts.length + reminders.length : 0;

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <h1 className={styles.title}>Add to your books</h1>

        <nav aria-label="Add" className={styles.add}>
          {NEW_ENTRIES.map(({kind, label}) => {
            const {Icon, className} = KINDS[kind];
            return (
              <IntentLink
                key={kind}
                className={styles.addButton}
                intent="create"
                params={{type: "transactions", template: ENTRY_TEMPLATES[kind]}}
              >
                <Icon className={className} size={24} strokeWidth={2} />
                {label}
              </IntentLink>
            );
          })}
          <IntentLink
            className={styles.addButton}
            intent="create"
            params={{type: "note", template: "note"}}
          >
            <NotebookPen size={24} strokeWidth={2} />
            Note
          </IntentLink>
        </nav>

        <PrivacyCard />

        {!overview ? (
          <div className={styles.loading}>
            {failed ? (
              <p>
                The figures didn&apos;t load.{" "}
                <button type="button" className={styles.link} onClick={reload}>
                  Try again
                </button>
              </p>
            ) : (
              <Spinner muted />
            )}
          </div>
        ) : (
          <>
            <dl className={styles.figures}>
              {[
                ["Cash at home", overview.wealth.cash],
                ["Lent out", overview.totals.lentMoney],
                ["New notes", overview.wealth.notesValue],
                ["Trading", overview.wealth.tradingValue],
                ["Gold", overview.wealth.goldValue],
                ["Net worth", overview.netWorth],
              ].map(([label, amount]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{formatInr(Number(amount))}</dd>
                </div>
              ))}
            </dl>

            <div className={styles.columns}>
              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <h2>Latest entries</h2>
                  <StudioPath path="transactions" className={styles.link}>
                    All {overview.entryCount}
                  </StudioPath>
                </div>
                {overview.latest.length > 0 ? (
                  <ul>
                    {overview.latest.map((entry) => (
                      <EntryRow key={entry._id} entry={entry} />
                    ))}
                  </ul>
                ) : (
                  <p className={styles.empty}>Add your first income or expense above.</p>
                )}
              </section>

              <div className={styles.side}>
                {needsLook > 0 && (
                  <section className={styles.panel}>
                    <div className={styles.todo}>
                      <div className={styles.panelHead}>
                        <h2>Needs a look</h2>
                      </div>
                    </div>
                    <ul>
                      {overview.drafts.map((draft) => (
                        <DraftRow key={draft._id} draft={draft} />
                      ))}
                      {reminders.map(({path, title, detail}) => (
                        <li key={path}>
                          <StudioPath path={path} className={styles.item}>
                            <span className={styles.itemTitle}>{title}</span>
                            <span className={styles.meta}>{detail}</span>
                          </StudioPath>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section className={styles.panel}>
                  <div className={styles.panelHead}>
                    <h2>Lent out</h2>
                    <span className={`${styles.amount} ${KINDS.lent.className}`}>
                      {formatInr(overview.totals.lentMoney)}
                    </span>
                  </div>
                  {overview.lent.length > 0 ? (
                    <ul>
                      {overview.lent.map((entry) => (
                        <li key={entry._id}>
                          <IntentLink
                            className={styles.item}
                            intent="edit"
                            params={{id: entry._id, type: "transactions"}}
                          >
                            <span className={styles.itemTitle}>
                              {entry.borrower?.name || "Someone"}
                            </span>
                            <span className={styles.amount}>
                              {formatInr(entry.transactionAmount)}
                            </span>
                            <span className={styles.meta}>
                              Since {formatDate(entry.transactionDate)}
                            </span>
                          </IntentLink>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={styles.empty}>Nobody owes you money.</p>
                  )}
                </section>

                <p className={styles.status}>
                  <ShieldCheck size={16} aria-hidden />
                  New records are private as soon as you publish them.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
