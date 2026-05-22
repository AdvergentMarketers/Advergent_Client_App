import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { supabase } from '../../../utils/supabase'; 
import { Film, Image as ImageIcon, Download } from 'lucide-react-native';
import * as FileSystem from 'expo-file-system/legacy'; 
import * as MediaLibrary from 'expo-media-library';

export default function ClientVaultScreen() {
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadVault() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data: clientRecord } = await supabase
        .from('clients')
        .select('id')
        .eq('auth_user_id', user.id)
        .single();
      
      if (!clientRecord) { setLoading(false); return; }

      const { data, error } = await supabase
        .from('vault_assets')
        .select('*')
        .eq('client_id', clientRecord.id)
        .order('created_at', { ascending: false });
      
      if (data) setAssets(data);
      setLoading(false);
    }
    loadVault();
  }, []);

  const groupedAssets = assets.reduce((groups: any, asset) => {
    const date = new Date(asset.created_at).toLocaleDateString('en-IN', { month: 'long', day: 'numeric', year: 'numeric' });
    if (!groups[date]) groups[date] = [];
    groups[date].push(asset);
    return groups;
  }, {});

  const handleDownload = async (asset: any) => {
    setDownloadingId(asset.id);
    
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync(true);
      if (status !== 'granted') {
        Alert.alert("Permission Needed", "We need access to your photos to save deliverables directly to your device.");
        return;
      }

      // FIX: Safely extract the exact extension from the URL (e.g., mp4, jpg, png)
      const fileExt = asset.file_url.split('.').pop()?.split('?')[0] || 'jpg';
      
      // FIX: Ensure the file name has no weird characters and strictly ends with the extension
      const safeName = asset.file_name.replace(/[^a-zA-Z0-9]/g, '_');
      const fileUri = `${FileSystem.documentDirectory}${safeName}.${fileExt}`;
      
      const downloadResult = await FileSystem.downloadAsync(asset.file_url, fileUri);

      // Save to Camera Roll
      await MediaLibrary.saveToLibraryAsync(downloadResult.uri);

      Alert.alert("Download Complete", `${asset.file_name} has been saved to your photo gallery.`);
      
    } catch (error: any) {
      Alert.alert("Download Failed", "There was an issue saving this file: " + error.message);
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#0055FF" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text style={styles.title}>Deliverables<Text style={styles.dot}>.</Text></Text>
        <Text style={styles.subtitle}>Your approved creative assets, ready for deployment.</Text>
      </View>

      {assets.length === 0 ? (
        <View style={styles.emptyState}>
          <Film color="#52525B" size={32} />
          <Text style={styles.emptyText}>No new assets are currently available.</Text>
        </View>
      ) : (
        Object.keys(groupedAssets).map((date) => (
          <View key={date} style={styles.dateGroup}>
            <Text style={styles.dateHeader}>{date}</Text>
            
            <View style={styles.grid}>
              {groupedAssets[date].map((asset: any) => (
                <View key={asset.id} style={styles.card}>
                  
                  <View style={styles.thumbnailContainer}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{asset.file_type}</Text>
                    </View>
                    {asset.file_type.toLowerCase() === 'reel' ? (
                      <Film color="#0055FF" size={28} />
                    ) : (
                      <ImageIcon color="#0055FF" size={28} />
                    )}
                  </View>
                  
                  <Text style={styles.fileName} numberOfLines={1}>{asset.file_name}</Text>
                  
                  <TouchableOpacity 
                    style={styles.downloadBtn} 
                    onPress={() => handleDownload(asset)}
                    disabled={downloadingId === asset.id}
                  >
                    {downloadingId === asset.id ? (
                      <ActivityIndicator color="#0055FF" size="small" />
                    ) : (
                      <>
                        <Download color="#0055FF" size={14} />
                        <Text style={styles.downloadBtnText}>Download</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  
                </View>
              ))}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  centered: { justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 24, paddingBottom: 100 },
  header: { marginTop: 40, marginBottom: 32 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', marginBottom: 4 },
  dot: { color: '#0055FF' },
  subtitle: { fontSize: 14, color: '#A1A1AA', fontWeight: '500' },
  emptyState: { backgroundColor: '#141414', borderColor: 'rgba(39, 39, 42, 0.5)', borderWidth: 1, borderRadius: 16, padding: 40, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#A1A1AA', fontWeight: '500', marginTop: 12 },
  dateGroup: { marginBottom: 32 },
  dateHeader: { fontSize: 12, fontWeight: 'bold', color: '#71717A', textTransform: 'uppercase', letterSpacing: 1, borderBottomWidth: 1, borderBottomColor: 'rgba(39, 39, 42, 0.5)', paddingBottom: 8, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { backgroundColor: '#141414', borderColor: 'rgba(39, 39, 42, 0.8)', borderWidth: 1, borderRadius: 16, padding: 12, width: '48%', marginBottom: 16 },
  thumbnailContainer: { height: 96, backgroundColor: '#0A0A0A', borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderColor: 'rgba(39, 39, 42, 0.5)', borderWidth: 1, marginBottom: 12 },
  badge: { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(39, 39, 42, 0.8)', paddingHorizontal: 6, paddingVertical: 4, borderRadius: 4, zIndex: 10 },
  badgeText: { color: '#D4D4D8', fontSize: 9, fontWeight: 'bold', textTransform: 'uppercase' },
  fileName: { fontSize: 12, fontWeight: 'bold', color: '#D4D4D8', marginBottom: 16 },
  downloadBtn: { backgroundColor: 'rgba(0, 85, 255, 0.1)', borderColor: 'rgba(0, 85, 255, 0.3)', borderWidth: 1, borderRadius: 8, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 'auto' },
  downloadBtnText: { color: '#0055FF', fontSize: 12, fontWeight: 'bold' },
});