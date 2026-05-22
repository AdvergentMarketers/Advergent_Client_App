// app/(tabs)/invoices.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Receipt } from 'lucide-react-native';

export default function InvoicesScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Invoices<Text style={styles.dot}>.</Text></Text>
        <Text style={styles.subtitle}>Your billing history and upcoming payments.</Text>
      </View>

      <View style={styles.emptyState}>
        <View style={styles.iconCircle}>
          <Receipt color="#52525B" size={40} />
        </View>
        <Text style={styles.emptyTitle}>No Invoices Yet</Text>
        <Text style={styles.emptyText}>
          Your billing history will appear here once your first cycle is complete and an invoice is generated.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A', padding: 24 },
  header: { marginTop: 40, marginBottom: 32 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', marginBottom: 4 },
  dot: { color: '#0055FF' },
  subtitle: { fontSize: 14, color: '#A1A1AA', fontWeight: '500' },
  emptyState: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    marginTop: -80 // Slightly bumps it up for visual balance
  },
  iconCircle: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: 'rgba(39, 39, 42, 0.5)',
    borderRadius: 100,
    padding: 24,
    marginBottom: 24
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12
  },
  emptyText: { 
    color: '#A1A1AA', 
    fontWeight: '500', 
    textAlign: 'center',
    maxWidth: '80%',
    lineHeight: 22
  },
});