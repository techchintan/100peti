import {Amount, EmptyState, PageHeader, StudioLink} from "@/components/finance/page-shell";
import {AddPersonButton, PersonMenu} from "@/components/records/list-actions";
import {getPeoplePageData} from "@/lib/finance/data";
import type {Person} from "@/lib/finance/types";
import {formatInr} from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = {title: "People"};

const STUDIO_HREF = "/studio/structure/intermediaries";

export default async function PeoplePage() {
  const people = await getPeoplePageData();

  return (
    <>
      <PageHeader title="People" description="Everyone money comes from, goes to or is lent to.">
        <StudioLink href={STUDIO_HREF}>Manage in Studio</StudioLink>
        <AddPersonButton />
      </PageHeader>

      {people.length === 0 ? (
        <EmptyState
          title="Nobody here yet"
          description="Add the people you give money to and get it from. New names in Rokda land here too."
        >
          <AddPersonButton />
        </EmptyState>
      ) : (
        <ul className="panel divide-y">
          {people.map((person) => (
            <PersonRow key={person._id} person={person} />
          ))}
        </ul>
      )}
    </>
  );
}

function PersonRow({person}: {person: Person}) {
  const bank = [person.bankName, person.bankLocation].filter(Boolean).join(", ");
  const codes = [
    person.accountNumber ? ["Account", person.accountNumber] : null,
    person.ifscCode ? ["IFSC", person.ifscCode] : null,
    person.swiftCode ? ["SWIFT", person.swiftCode] : null,
  ].filter((code) => code !== null);

  return (
    <li className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-2 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_9rem_auto]">
      <div className="min-w-0">
        <h2 className="text-lg leading-snug font-semibold break-words">{person.name}</h2>
        <p className="text-muted-foreground text-sm">
          {[person.relationship, person.mobileNumber].filter(Boolean).join(", ") || "No details"}
        </p>
      </div>

      <div className="order-last col-span-2 min-w-0 text-sm md:order-none md:col-span-1">
        {bank ? <p>{bank}</p> : null}
        {codes.map(([label, value]) => (
          <p key={label} className="text-muted-foreground break-all">
            {label} <Amount className="text-foreground">{value}</Amount>
          </p>
        ))}
      </div>

      <div className="order-3 col-span-2 text-sm md:order-none md:col-span-1 md:text-right">
        {person.lentMoney > 0 ? (
          <p className="text-lent font-semibold">
            Owes <Amount>{formatInr(person.lentMoney)}</Amount>
          </p>
        ) : null}
        <p className="text-muted-foreground">
          {person.entryCount === 0
            ? "No entries"
            : `${person.entryCount} ${person.entryCount === 1 ? "entry" : "entries"}`}
        </p>
      </div>

      <PersonMenu person={person} />
    </li>
  );
}
