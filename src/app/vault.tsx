import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Linking } from 'react-native';
import { supabase } from '../../utils/supabase'; // Adjust this import path if needed
import { Film, Image as ImageIcon, Download } from 'lucide-react-native';

export default function ClientVaultScreen() {
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadVault() {
      const { data, error } = await supabase
        .from('vault_assets')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (data) setAssets(data);
      setLoading(false);
    }
    loadVault();
  }, []);

  // Group assets by Date
  const groupedAssets = assets.reduce((groups, asset) => {
    const date = new Date(asset.created_at).toLocaleDateString('en-IN', { month: 'long', day: 'numeric', year: 'numeric' });
    if (!groups[date]) groups[date] = [];
    groups[date].push(asset);
    return groups;
  }, {});

  // Handles opening the file on a mobile device
  const handleDownload = async (url: string) => {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      alert("Cannot open this file type on this device.");
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Unlocking vault...</Text>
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
                  
                  {/* Thumbnail Area */}
                  <View style={styles.thumbnailContainer}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{asset.file_type}</Text>
                    </View>
                    {asset.file_type.toLowerCase() === 'reel' ? (
                      <Film color="#2563EB" size={28} />
                    ) : (
                      <ImageIcon color="#2563EB" size={28} />
                    )}
                  </View>
                  
                  {/* Metadata */}
                  <Text style={styles.fileName} numberOfLines={1}>{asset.file_name}</Text>
                  
                  {/* Download Button */}
                  <TouchableOpacity 
                    style={styles.downloadBtn} 
                    onPress={() => handleDownload(asset.file_url)}
                  >
                    <Download color="#3B82F6" size={14} />
                    <Text style={styles.downloadBtnText}>Download</Text>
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
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  header: {
    marginTop: 40,
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  dot: {
    color: '#2563EB',
  },
  subtitle: {
    fontSize: 14,
    color: '#A1A1AA',
    fontWeight: '500',
  },
  loadingText: {
    color: '#71717A',
    marginTop: 12,
    fontWeight: '600',
  },
  emptyState: {
    backgroundColor: '#141414',
    borderColor: 'rgba(39, 39, 42, 0.5)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#A1A1AA',
    fontWeight: '500',
    marginTop: 12,
  },
  dateGroup: {
    marginBottom: 32,
  },
  dateHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#71717A',
    textTransform: 'uppercase',
    letterSpacing: 1,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(39, 39, 42, 0.5)',
    paddingBottom: 8,
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: '#141414',
    borderColor: 'rgba(39, 39, 42, 0.8)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    width: '48%', // Creates a two-column grid
    marginBottom: 16,
  },
  thumbnailContainer: {
    height: 96,
    backgroundColor: '#0A0A0A',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'rgba(39, 39, 42, 0.5)',
    borderWidth: 1,
    marginBottom: 12,
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(39, 39, 42, 0.8)',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 4,
  },
  badgeText: {
    color: '#D4D4D8',
    fontSize: 9,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  fileName: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#D4D4D8',
    marginBottom: 16,
  },
  downloadBtn: {
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    borderColor: 'rgba(30, 58, 138, 0.3)',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 'auto',
  },
  downloadBtnText: {
    color: '#3B82F6',
    fontSize: 12,
    fontWeight: 'bold',
  },
});