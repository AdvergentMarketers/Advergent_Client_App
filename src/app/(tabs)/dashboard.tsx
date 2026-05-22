import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { supabase } from '../../../utils/supabase';
import { LogOut } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';

export default function DashboardScreen() {
  const [reports, setReports] = useState<any[]>([]);
  const [clientName, setClientName] = useState('Loading...');
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function fetchDashboardData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: clientRecord } = await supabase
        .from('clients')
        .select('id, company_name')
        .eq('auth_user_id', user.id)
        .single();
      
      if (clientRecord) {
        setClientName(clientRecord.company_name);

        const { data: reportData } = await supabase
          .from('weekly_reports')
          .select('*')
          .eq('client_id', clientRecord.id)
          .order('week_start_date', { ascending: false });

        if (reportData && reportData.length > 0) {
          setReports(reportData);
        }
      }
      setLoading(false);
    }
    fetchDashboardData();
  }, []);
  
  const handleLogout = async () => {
    try {
      // 1. Tell the Supabase server to kill the active session
      await supabase.auth.signOut();
      
      // 2. Brutally wipe the phone's memory so the Auto-Login script can't find a zombie token
      await AsyncStorage.clear();
      
      // 3. Force the app back to the root index.tsx screen
      router.replace('/'); 
      
    } catch (error: any) {
      Alert.alert("Logout Error", "Something went wrong while signing out.");
      console.error(error);
    }
  };

  // The Predictable Path Mobile Pull
  const handleDownloadPDF = async (report: any) => {
    if (!report || !report.id) return; 
    setDownloadingId(report.id);
    
    try {
      const safeDate = report.week_start_date.split('T')[0];
      const exactFileName = `${report.client_id}_${safeDate}.pdf`;
      
      // 1. Get the base public URL
      const { data } = supabase.storage.from('report_pdfs').getPublicUrl(exactFileName);
      
      // 2. THE MAGIC TRICK: Append the download query to force a file save
      // We can even give it a clean, human-readable name for the client's phone!
      const forceDownloadUrl = `${data.publicUrl}?download=Advergent_Report_${safeDate}.pdf`;

      // 3. Launch the forced download URL
      const supported = await Linking.canOpenURL(forceDownloadUrl);
      if (supported) {
        await Linking.openURL(forceDownloadUrl);
      } else {
        throw new Error("Cannot open this URL");
      }
      
    } catch (error: any) {
      Alert.alert(
        "Could not download report", 
        "Please ensure you have a stable connection."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const latestReport = reports[0];
  const reelsArr = latestReport?.reels_data || [];
  const postsArr = latestReport?.carousels_data || [];
  const adsArr = latestReport?.ads_data || [];

  const totalReelsCount = reelsArr.length;
  const totalPostsCount = postsArr.length;
  const totalOrganicViews = 
    reelsArr.reduce((sum: number, item: any) => sum + (Number(item?.views) || 0), 0) + 
    postsArr.reduce((sum: number, item: any) => sum + (Number(item?.views) || 0), 0);
  const totalAdSpend = adsArr.reduce((sum: number, item: any) => sum + (Number(item?.ad_spend) || 0), 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      
      <View style={[styles.headerContainer, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.header}>{clientName}</Text>
        </View>
        <TouchableOpacity 
          onPress={handleLogout}
          style={{ backgroundColor: '#e2e8f0', padding: 10, borderRadius: 50 }}
        >
          <LogOut size={20} color="#1C1C1C" />
        </TouchableOpacity>
      </View>

      {/* The Hero Card (Latest Week) */}
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>LATEST REPORT</Text>
        <Text style={styles.heroTitle}>
          {latestReport?.week_start_date 
            ? `Week of ${new Date(latestReport.week_start_date).toLocaleDateString('en-IN')}` 
            : 'Loading date...'}
        </Text>
        
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Organic Views</Text>
            <Text style={styles.statValue}>{totalOrganicViews.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Ad Spend</Text>
            <Text style={[styles.statValue, { color: '#0055FF' }]}>
              ₹{totalAdSpend.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => handleDownloadPDF(latestReport)}
          disabled={downloadingId === latestReport?.id}
        >
          {downloadingId === latestReport?.id ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.primaryButtonText}>Download PDF Report</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Breakdown Section */}
      <Text style={styles.sectionTitle}>Current Content Flow</Text>
      <View style={styles.bentoGrid}>
        <View style={styles.bentoCard}>
          <Text style={styles.bentoTitle}>Reels</Text>
          <Text style={styles.bentoNumber}>{totalReelsCount}</Text>
        </View>
        <View style={styles.bentoCard}>
          <Text style={styles.bentoTitle}>Posts</Text>
          <Text style={styles.bentoNumber}>{totalPostsCount}</Text>
        </View>
      </View>

      {/* Historical Reports Archive */}
      {reports.length > 1 && (
        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Report Archive</Text>
      )}
      
      {reports.slice(1).map((report, index) => {
        if (!report || !report.id) return null; // Archive safety check
        return (
          <View key={report.id || `archive-${index}`} style={styles.archiveCard}>
            <View>
              <Text style={styles.archiveDate}>
                {report?.week_start_date 
                  ? `Week of ${new Date(report.week_start_date).toLocaleDateString('en-IN')}` 
                  : 'Loading...'}
              </Text>
              <Text style={styles.archiveSubtitle}>
                {(report?.reels_data?.length || 0) + (report?.carousels_data?.length || 0)} Assets Logged
              </Text>
            </View>
            
            <TouchableOpacity 
              style={styles.secondaryButton}
              onPress={() => handleDownloadPDF(report)}
              disabled={downloadingId === report.id}
            >
              {downloadingId === report.id ? (
                <ActivityIndicator color="#0055FF" size="small" />
              ) : (
                <Text style={styles.secondaryButtonText}>Download</Text>
              )}
            </TouchableOpacity>
          </View>
        )
      })}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F7F8', padding: 20 }, 
  centerContainer: { flex: 1, backgroundColor: '#F7F7F8', justifyContent: 'center', alignItems: 'center', padding: 20 }, 
  loadingText: { marginTop: 12, color: '#64748b', fontWeight: '500' },
  headerContainer: { marginBottom: 24, marginTop: 12 },
  greeting: { fontSize: 16, color: '#64748b', fontWeight: '600' },
  header: { fontSize: 28, fontWeight: '800', color: '#1C1C1C' }, 
  subtext: { color: '#64748b', textAlign: 'center', marginTop: 8 },
  heroCard: { backgroundColor: '#1C1C1C', padding: 24, borderRadius: 24, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 4, marginBottom: 32 }, 
  heroLabel: { color: '#0055FF', fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 4 }, 
  heroTitle: { color: '#ffffff', fontSize: 20, fontWeight: '700', marginBottom: 24 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#333333', paddingTop: 20, marginBottom: 24 },
  statBox: { flex: 1 },
  statLabel: { color: '#94a3b8', fontSize: 12, fontWeight: '600', marginBottom: 4 },
  statValue: { color: '#ffffff', fontSize: 24, fontWeight: '800' },
  primaryButton: { backgroundColor: '#0055FF', padding: 14, borderRadius: 12, alignItems: 'center', height: 50, justifyContent: 'center' },
  primaryButtonText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1C', marginBottom: 16 }, 
  bentoGrid: { flexDirection: 'row', gap: 12 },
  bentoCard: { flex: 1, backgroundColor: '#ffffff', padding: 20, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  bentoTitle: { fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 8 }, 
  bentoNumber: { color: '#1C1C1C', fontSize: 24, fontWeight: '800' }, 
  archiveCard: { backgroundColor: '#ffffff', padding: 16, borderRadius: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1 },
  archiveDate: { fontSize: 16, fontWeight: '700', color: '#1C1C1C' },
  archiveSubtitle: { fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: '500' },
  secondaryButton: { backgroundColor: '#F7F7F8', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', minWidth: 90, alignItems: 'center' },
  secondaryButtonText: { color: '#1C1C1C', fontWeight: '600', fontSize: 13 },
});