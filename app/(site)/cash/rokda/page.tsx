import {Amount, Figure, FigureStrip, PageHeader, StudioLink} from "@/components/finance/page-shell";
import {getRokdaPageData} from "@/lib/finance/data";
import {formatInr} from "@/lib/format";

import {Ledger} from "./ledger";

export const dynamic = "force-dynamic";
export const metadata = {title: "Rokda"};

export default async function RokdaPage() {
  const {transactions, totals} = await getRokdaPageData();

  return (
    <>
      <PageHeader title="Rokda" description="Every rupee in, out and lent.">
        <StudioLink href="/studio/structure/transactions">Add entry in Studio</StudioLink>
      </PageHeader>

      <FigureStrip>
        <Figure label="Cash at home">
          <Amount>{formatInr(totals.cash)}</Amount>
        </Figure>
        <Figure label="Income" tone="in">
          <Amount>{formatInr(totals.income)}</Amount>
        </Figure>
        <Figure label="Expense" tone="out">
          <Amount>{formatInr(totals.expense)}</Amount>
        </Figure>
        <Figure label="Lent out" tone="lent">
          <Amount>{formatInr(totals.lentMoney)}</Amount>
        </Figure>
      </FigureStrip>

      <Ledger entries={transactions} />
    </>
  );
}
