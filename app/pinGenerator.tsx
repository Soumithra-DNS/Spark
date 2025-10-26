import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function StartLiveExam() {
  const { question_set_id, code, duration_minutes, start_time } = useLocalSearchParams<{
    question_set_id: string;
    code: string;
    duration?: string;
    start_time?: string;
  }>();

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Live Exam Code</Text>

      <View style={styles.codeBox}>
        <Text style={styles.code}>{code}</Text>
      </View>

      {duration_minutes ? (
        <Text style={styles.details}>Duration: {parseInt(duration_minutes)} minutes</Text>
      ) : null}

      {start_time ? (
        <Text style={styles.details}>Start at: {new Date(start_time).toLocaleString()}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: 200,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  heading: {
    color: 'black',
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  codeBox: {
    marginTop: 80,
    padding: 10,
    paddingBottom: 40,
    backgroundColor: '#ffffff',
    borderRadius: 10,
  },
  code: {
    fontSize: 72,
    color: '#4FB7B3',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  details: {
    color: 'black',
    fontSize: 20,
    marginTop: 30,
    textAlign: 'center',
  },
  subtext: {
    color: 'gray',
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
  },
});
