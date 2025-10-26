import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';

interface ExamSession {
  id: string;
  student_name: string | null;
  score: number;
  submitted_at: string | null;
}

export default function LeaderboardScreen() {
  const { pin } = useLocalSearchParams<{ pin: string }>();
  const [data, setData] = useState<ExamSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (pin) fetchLeaderboard();
  }, [pin]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('exam_sessions')
        .select('id, student_name, score, submitted_at')
        .eq('pin', pin)
        .order('score', { ascending: false })
        .order('submitted_at', { ascending: true });

      if (error) throw error;

      setData(data || []);
    } catch (error: any) {
      console.error('Error fetching leaderboard:', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchLeaderboard();
  };

  const renderItem = ({ item, index }: { item: ExamSession; index: number }) => (
    <View
      style={[
        styles.row,
        index === 0 && styles.goldRow,
        index === 1 && styles.silverRow,
        index === 2 && styles.bronzeRow,
      ]}
    >
      <Text style={styles.rank}>{index + 1}</Text>
      <Text style={styles.name}>{item.student_name || 'Anonymous'}</Text>
      <Text style={styles.score}>{item.score}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🏆 Exam Leaderboard</Text>
      <Text style={styles.subtitle}>Session Code: {pin}</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#0ea5e9" style={{ marginTop: 40 }} />
      ) : data.length === 0 ? (
        <Text style={styles.noData}>No results found for this session.</Text>
      ) : (
        <FlatList
          data={data}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0ea5e9']} />
          }
          ListHeaderComponent={
            <View style={styles.headerRow}>
              <Text style={[styles.headerCell, { flex: 1 }]}>Rank</Text>
              <Text style={[styles.headerCell, { flex: 4 }]}>Student</Text>
              <Text style={[styles.headerCell, { flex: 1 }]}>Score</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#A8FBD3',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#0f172a',
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    color: '#475569',
    marginBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    padding: 10,
    borderRadius: 10,
    marginBottom: 6,
  },
  headerCell: {
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    elevation: 2,
    alignItems: 'center',
  },
  goldRow: { backgroundColor: '#fef08a' },
  silverRow: { backgroundColor: '#e5e7eb' },
  bronzeRow: { backgroundColor: '#fed7aa' },
  rank: { flex: 1, fontSize: 18, fontWeight: 'bold', color: '#0f172a', textAlign: 'center' },
  name: { flex: 4, fontSize: 16, color: '#1e293b' },
  score: { flex: 1, fontSize: 18, fontWeight: 'bold', color: '#0ea5e9', textAlign: 'center' },
  noData: {
    textAlign: 'center',
    color: '#64748b',
    marginTop: 40,
    fontSize: 16,
  },
});
