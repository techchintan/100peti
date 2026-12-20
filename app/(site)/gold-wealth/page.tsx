import {GoldWorkspace} from "@/components/gold/gold-workspace";
import {getGoldPageData} from "@/lib/finance/data";
import {todayInIndia} from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = {title: "Gold"};

export default async function GoldWealthPage() {
  const {items, settings} = await getGoldPageData();
  return <GoldWorkspace items={items} settings={settings} today={todayInIndia()} />;
}
