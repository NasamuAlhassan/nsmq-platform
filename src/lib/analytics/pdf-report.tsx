import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ContestAnalytics } from "@/lib/analytics/types";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica" },
  title: { fontSize: 18, marginBottom: 4, fontFamily: "Helvetica-Bold" },
  subtitle: { fontSize: 11, color: "#555", marginBottom: 20 },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#0D1B2A",
    color: "#fff",
    padding: 6,
    fontFamily: "Helvetica-Bold",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    padding: 6,
  },
  colName: { width: "30%" },
  colScore: { width: "15%" },
  colAcc: { width: "15%" },
  colTime: { width: "20%" },
  colBio: { width: "20%" },
  section: { marginTop: 16, fontSize: 12, fontFamily: "Helvetica-Bold" },
});

export function ContestReportPdf({ data }: { data: ContestAnalytics }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>NSMQ Contest Report</Text>
        <Text style={styles.subtitle}>
          {data.contestTitle} · Code {data.sessionCode} ·{" "}
          {new Date().toLocaleDateString()}
        </Text>

        <View style={styles.tableHeader}>
          <Text style={styles.colName}>Student</Text>
          <Text style={styles.colScore}>Score</Text>
          <Text style={styles.colAcc}>Accuracy</Text>
          <Text style={styles.colTime}>Avg Time (ms)</Text>
          <Text style={styles.colBio}>Biology %</Text>
        </View>

        {data.students.map((s) => (
          <View key={s.studentId} style={styles.tableRow}>
            <Text style={styles.colName}>{s.name}</Text>
            <Text style={styles.colScore}>{s.totalScore}</Text>
            <Text style={styles.colAcc}>{s.accuracyPercent}%</Text>
            <Text style={styles.colTime}>{s.avgResponseTimeMs}</Text>
            <Text style={styles.colBio}>{s.subjects.biology.accuracy}%</Text>
          </View>
        ))}

        <Text style={styles.section}>Round Scores (top student)</Text>
        {data.students[0] && (
          <View>
            {Object.entries(data.students[0].rounds).map(([round, stats]) => (
              <Text key={round}>
                {round}: {stats.score} pts ({stats.correct}/{stats.total}{" "}
                correct)
              </Text>
            ))}
          </View>
        )}
      </Page>
    </Document>
  );
}