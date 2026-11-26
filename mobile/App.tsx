import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type TabKey = "home" | "leads" | "bookings" | "dial" | "more";

type Lead = {
  name: string;
  stage: string;
  source: string;
  phone: string;
};

const leads: Lead[] = [
  { name: "Punit Kumar", stage: "In-progress", source: "Website enquiry", phone: "+91 95996 36543" },
  { name: "Ananya Sharma", stage: "Follow-up", source: "WhatsApp", phone: "+91 98765 43210" },
  { name: "Rahul Mehta", stage: "Uncontacted", source: "Referral", phone: "+91 98123 45678" },
];

const colors = {
  background: "#F7F5FA",
  card: "#FFFFFF",
  ink: "#231D2B",
  muted: "#756D7D",
  purple: "#7139C6",
  purpleSoft: "#F0E8FC",
  border: "#E8E1EF",
  green: "#21895B",
  orange: "#C97722",
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [search, setSearch] = useState("");

  const filteredLeads = useMemo(
    () => leads.filter((lead) => `${lead.name} ${lead.phone}`.toLowerCase().includes(search.toLowerCase())),
    [search],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.app}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brand}>TripZipper</Text>
            <Text style={styles.workspace}>Hospitality Group</Text>
          </View>
          <Pressable style={styles.avatar} accessibilityLabel="Open profile">
            <Text style={styles.avatarText}>ZA</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {activeTab === "home" && <HomeScreen onNavigate={setActiveTab} />}
          {activeTab === "leads" && (
            <LeadsScreen search={search} setSearch={setSearch} filteredLeads={filteredLeads} />
          )}
          {activeTab === "bookings" && <BookingsScreen />}
          {activeTab === "dial" && <DialScreen />}
          {activeTab === "more" && <MoreScreen />}
        </ScrollView>

        <View style={styles.bottomNav}>
          {([
            ["home", "Home"],
            ["leads", "Leads"],
            ["bookings", "Bookings"],
            ["dial", "Dial"],
            ["more", "More"],
          ] as [TabKey, string][]).map(([key, label]) => (
            <Pressable key={key} style={styles.navItem} onPress={() => setActiveTab(key)} accessibilityRole="button">
              <View style={[styles.navIndicator, activeTab === key && styles.navIndicatorActive]} />
              <Text style={[styles.navLabel, activeTab === key && styles.navLabelActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

function HomeScreen({ onNavigate }: { onNavigate: (tab: TabKey) => void }) {
  return (
    <View style={styles.sectionGap}>
      <View>
        <Text style={styles.eyebrow}>MONDAY, 21 SEPTEMBER</Text>
        <Text style={styles.heading}>Good morning, Akshanshu</Text>
        <Text style={styles.subheading}>Here is what needs your attention today.</Text>
      </View>

      <View style={styles.heroCard}>
        <View style={styles.heroCopy}>
          <Text style={styles.heroEyebrow}>TODAY&apos;S OVERVIEW</Text>
          <Text style={styles.heroTitle}>Keep every trip moving forward.</Text>
          <Text style={styles.heroDescription}>Review leads, follow up with travellers, and keep bookings on track.</Text>
          <Pressable style={styles.primaryButton} onPress={() => onNavigate("leads")}><Text style={styles.primaryButtonText}>View my leads</Text></Pressable>
        </View>
        <View style={styles.heroShape}><Text style={styles.heroShapeText}>TRIP</Text><Text style={styles.heroShapeText}>ZIPPER</Text></View>
      </View>

      <View style={styles.statsGrid}>
        <StatCard label="Open leads" value="24" detail="6 need follow-up" tone="purple" />
        <StatCard label="Upcoming trips" value="12" detail="Next 30 days" tone="green" />
        <StatCard label="Pending payments" value="₹84K" detail="Across 7 bookings" tone="orange" />
        <StatCard label="Calls today" value="18" detail="72% connected" tone="blue" />
      </View>

      <SectionHeader title="Quick actions" />
      <View style={styles.actionGrid}>
        <ActionButton label="Add lead" onPress={() => onNavigate("leads")} />
        <ActionButton label="New booking" onPress={() => onNavigate("bookings")} />
        <ActionButton label="Start calling" onPress={() => onNavigate("dial")} />
      </View>

      <SectionHeader title="Recent activity" action="View all" />
      <View style={styles.card}>
        <ActivityRow title="Payment received from Punit Kumar" detail="Booking TPZ-1042 · 12 minutes ago" />
        <ActivityRow title="New lead assigned to you" detail="Ananya Sharma · 1 hour ago" />
        <ActivityRow title="Follow-up scheduled" detail="Rahul Mehta · Tomorrow at 10:30 AM" last />
      </View>
    </View>
  );
}

function LeadsScreen({ search, setSearch, filteredLeads }: { search: string; setSearch: (value: string) => void; filteredLeads: Lead[] }) {
  return (
    <View style={styles.sectionGap}>
      <View><Text style={styles.eyebrow}>LEAD MANAGEMENT</Text><Text style={styles.heading}>My leads</Text><Text style={styles.subheading}>Stay on top of every traveller conversation.</Text></View>
      <TextInput style={styles.searchInput} placeholder="Search by name or number" placeholderTextColor={colors.muted} value={search} onChangeText={setSearch} />
      <View style={styles.filterRow}><FilterChip label="All leads" active /><FilterChip label="Follow-up" /><FilterChip label="Uncontacted" /></View>
      <View style={styles.card}>{filteredLeads.map((lead, index) => <LeadRow key={lead.phone} lead={lead} last={index === filteredLeads.length - 1} />)}</View>
    </View>
  );
}

function BookingsScreen() {
  return <View style={styles.sectionGap}><View><Text style={styles.eyebrow}>TRIP OPERATIONS</Text><Text style={styles.heading}>Bookings</Text><Text style={styles.subheading}>Track upcoming travel and payment status.</Text></View><View style={styles.card}><BookingRow code="TPZ-1042" title="Delhi · Dubai · Delhi" date="24 Sep – 29 Sep" status="Payment pending" /><BookingRow code="TPZ-1038" title="Bengaluru · Bali" date="04 Oct – 10 Oct" status="Confirmed" last /></View><Pressable style={styles.outlineButton}><Text style={styles.outlineButtonText}>View all bookings</Text></Pressable></View>;
}

function DialScreen() {
  return <View style={styles.sectionGap}><View><Text style={styles.eyebrow}>CALLING WORKSPACE</Text><Text style={styles.heading}>Dial dashboard</Text><Text style={styles.subheading}>Reach your leads from one focused workspace.</Text></View><View style={styles.callCard}><View><Text style={styles.callLabel}>CALL OVERVIEW</Text><Text style={styles.callValue}>72%</Text><Text style={styles.callDetail}>Connected today</Text></View><View style={styles.callCircle}><Text style={styles.callCircleText}>18</Text><Text style={styles.callCircleLabel}>calls</Text></View></View><View style={styles.statsGrid}><StatCard label="Active agents" value="1/15" detail="Ready to call" tone="green" /><StatCard label="Follow-ups" value="08" detail="Due today" tone="orange" /></View><Pressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>Start calling</Text></Pressable></View>;
}

function MoreScreen() {
  return <View style={styles.sectionGap}><View><Text style={styles.eyebrow}>WORKSPACE</Text><Text style={styles.heading}>More</Text><Text style={styles.subheading}>Tools and settings for your team.</Text></View><View style={styles.card}>{["Reports", "Templates", "Team settings", "Help centre"].map((item, index) => <Pressable key={item} style={[styles.menuRow, index === 3 && styles.menuRowLast]}><Text style={styles.menuTitle}>{item}</Text><Text style={styles.chevron}>›</Text></Pressable>)}</View></View>;
}

function StatCard({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: "purple" | "green" | "orange" | "blue" }) {
  return <View style={styles.statCard}><View style={[styles.statDot, { backgroundColor: tone === "purple" ? colors.purple : tone === "green" ? colors.green : tone === "orange" ? colors.orange : "#3A77B8" }]} /><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text><Text style={styles.statDetail}>{detail}</Text></View>;
}

function SectionHeader({ title, action }: { title: string; action?: string }) { return <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{title}</Text>{action && <Text style={styles.sectionAction}>{action}</Text>}</View>; }
function ActionButton({ label, onPress }: { label: string; onPress: () => void }) { return <Pressable style={styles.actionButton} onPress={onPress}><Text style={styles.actionPlus}>+</Text><Text style={styles.actionLabel}>{label}</Text></Pressable>; }
function ActivityRow({ title, detail, last }: { title: string; detail: string; last?: boolean }) { return <View style={[styles.activityRow, last && styles.activityRowLast]}><View style={styles.activityDot} /><View style={styles.activityCopy}><Text style={styles.activityTitle}>{title}</Text><Text style={styles.activityDetail}>{detail}</Text></View></View>; }
function FilterChip({ label, active }: { label: string; active?: boolean }) { return <View style={[styles.filterChip, active && styles.filterChipActive]}><Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text></View>; }
function LeadRow({ lead, last }: { lead: Lead; last?: boolean }) { return <View style={[styles.leadRow, last && styles.leadRowLast]}><View style={styles.leadAvatar}><Text style={styles.leadAvatarText}>{lead.name.split(" ").map((part) => part[0]).join("")}</Text></View><View style={styles.leadCopy}><Text style={styles.leadName}>{lead.name}</Text><Text style={styles.leadDetail}>{lead.phone} · {lead.source}</Text></View><View style={styles.stageBadge}><Text style={styles.stageText}>{lead.stage}</Text></View></View>; }
function BookingRow({ code, title, date, status, last }: { code: string; title: string; date: string; status: string; last?: boolean }) { return <View style={[styles.bookingRow, last && styles.bookingRowLast]}><View style={styles.bookingIcon}><Text style={styles.bookingIconText}>✦</Text></View><View style={styles.bookingCopy}><Text style={styles.bookingTitle}>{title}</Text><Text style={styles.bookingDetail}>{code} · {date}</Text></View><Text style={[styles.bookingStatus, status === "Confirmed" && styles.confirmed]}>{status}</Text></View>; }

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  app: { flex: 1, backgroundColor: colors.background },
  topBar: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, backgroundColor: colors.card, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: colors.border },
  brand: { color: colors.purple, fontSize: 21, fontWeight: "800", letterSpacing: -0.6 },
  workspace: { color: colors.muted, fontSize: 12, marginTop: 2 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.purpleSoft, justifyContent: "center", alignItems: "center" },
  avatarText: { color: colors.purple, fontWeight: "800", fontSize: 12 },
  content: { padding: 20, paddingBottom: 32 },
  sectionGap: { gap: 18 },
  eyebrow: { color: colors.purple, fontSize: 11, fontWeight: "800", letterSpacing: 1.1, marginBottom: 7 },
  heading: { color: colors.ink, fontSize: 28, fontWeight: "800", letterSpacing: -0.8 },
  subheading: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 5 },
  heroCard: { minHeight: 210, borderRadius: 22, backgroundColor: "#E9DDF8", padding: 22, overflow: "hidden", flexDirection: "row" },
  heroCopy: { flex: 1, zIndex: 2 },
  heroEyebrow: { color: colors.purple, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  heroTitle: { color: colors.ink, fontSize: 24, lineHeight: 29, fontWeight: "800", marginTop: 10, maxWidth: 230 },
  heroDescription: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8, maxWidth: 245 },
  heroShape: { position: "absolute", right: -26, bottom: -20, width: 155, height: 155, borderRadius: 78, backgroundColor: colors.purple, transform: [{ rotate: "-13deg" }], justifyContent: "center", paddingLeft: 26 },
  heroShapeText: { color: "#FFF", fontSize: 23, fontWeight: "900", letterSpacing: 2 },
  primaryButton: { backgroundColor: colors.purple, borderRadius: 12, minHeight: 46, justifyContent: "center", alignItems: "center", paddingHorizontal: 18, marginTop: 18 },
  primaryButtonText: { color: "#FFF", fontSize: 14, fontWeight: "800" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: { backgroundColor: colors.card, borderRadius: 15, borderWidth: 1, borderColor: colors.border, padding: 14, width: "48.3%", minHeight: 114 },
  statDot: { height: 7, width: 7, borderRadius: 4, marginBottom: 11 },
  statLabel: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  statValue: { color: colors.ink, fontSize: 23, fontWeight: "800", marginTop: 4 },
  statDetail: { color: colors.muted, fontSize: 11, marginTop: 3 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: "800" },
  sectionAction: { color: colors.purple, fontSize: 13, fontWeight: "700" },
  actionGrid: { flexDirection: "row", gap: 10 },
  actionButton: { flex: 1, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 14, minHeight: 88 },
  actionPlus: { color: colors.purple, fontSize: 22, fontWeight: "400" },
  actionLabel: { color: colors.ink, fontSize: 12, fontWeight: "700", marginTop: 12 },
  card: { backgroundColor: colors.card, borderRadius: 17, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 15 },
  activityRow: { flexDirection: "row", gap: 11, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  activityRowLast: { borderBottomWidth: 0 },
  activityDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.purple, marginTop: 5 },
  activityCopy: { flex: 1 },
  activityTitle: { color: colors.ink, fontSize: 13, fontWeight: "700" },
  activityDetail: { color: colors.muted, fontSize: 12, marginTop: 4 },
  searchInput: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 13, paddingHorizontal: 15, minHeight: 48, color: colors.ink, fontSize: 14 },
  filterRow: { flexDirection: "row", gap: 8 },
  filterChip: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  filterChipActive: { borderColor: colors.purple, backgroundColor: colors.purpleSoft },
  filterText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  filterTextActive: { color: colors.purple },
  leadRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  leadRowLast: { borderBottomWidth: 0 },
  leadAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.purpleSoft, justifyContent: "center", alignItems: "center" },
  leadAvatarText: { color: colors.purple, fontSize: 11, fontWeight: "800" },
  leadCopy: { flex: 1 },
  leadName: { color: colors.ink, fontSize: 13, fontWeight: "800" },
  leadDetail: { color: colors.muted, fontSize: 11, marginTop: 4 },
  stageBadge: { borderRadius: 8, backgroundColor: "#FFF3E5", paddingHorizontal: 8, paddingVertical: 6 },
  stageText: { color: colors.orange, fontSize: 10, fontWeight: "800" },
  bookingRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  bookingRowLast: { borderBottomWidth: 0 },
  bookingIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.purpleSoft, alignItems: "center", justifyContent: "center" },
  bookingIconText: { color: colors.purple, fontSize: 16 },
  bookingCopy: { flex: 1 },
  bookingTitle: { color: colors.ink, fontSize: 13, fontWeight: "800" },
  bookingDetail: { color: colors.muted, fontSize: 11, marginTop: 4 },
  bookingStatus: { color: colors.orange, fontSize: 10, fontWeight: "800", maxWidth: 75, textAlign: "right" },
  confirmed: { color: colors.green },
  outlineButton: { minHeight: 46, borderWidth: 1, borderColor: colors.purple, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  outlineButtonText: { color: colors.purple, fontWeight: "800", fontSize: 14 },
  callCard: { borderRadius: 20, backgroundColor: colors.purple, padding: 22, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  callLabel: { color: "#DCCAF5", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  callValue: { color: "#FFF", fontSize: 42, fontWeight: "900", marginTop: 7 },
  callDetail: { color: "#EADFF7", fontSize: 13 },
  callCircle: { width: 94, height: 94, borderRadius: 47, borderWidth: 8, borderColor: "#AC82E4", alignItems: "center", justifyContent: "center" },
  callCircleText: { color: "#FFF", fontSize: 22, fontWeight: "900" },
  callCircleLabel: { color: "#EADFF7", fontSize: 11 },
  menuRow: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: colors.border },
  menuRowLast: { borderBottomWidth: 0 },
  menuTitle: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  chevron: { color: colors.muted, fontSize: 24, fontWeight: "300" },
  bottomNav: { height: 73, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: "row", justifyContent: "space-around", paddingTop: 9 },
  navItem: { alignItems: "center", minWidth: 54 },
  navIndicator: { height: 3, width: 24, borderRadius: 2, backgroundColor: "transparent", marginBottom: 9 },
  navIndicatorActive: { backgroundColor: colors.purple },
  navLabel: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  navLabelActive: { color: colors.purple },
});
