import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

// Helper function to get a date 5 minutes in the future
const getInitialFutureDate = () => {
  const now = new Date();
  const future = new Date(now.getTime() + 5 * 60000);
  return future;
};

export default function SetExamTime() {
  const { question_set_id } = useLocalSearchParams<{ question_set_id: string }>();
  const router = useRouter();

  // Initial State Setup
  const initialDate = getInitialFutureDate();
  const [durationHours, setDurationHours] = useState<string>('0');
  const [durationMinutes, setDurationMinutes] = useState<string>('30');
  const [loading, setLoading] = useState(false);
  
  // New States for Manual Date/Time Input
  const [startDay, setStartDay] = useState(initialDate.getDate().toString().padStart(2, '0'));
  const [startMonth, setStartMonth] = useState((initialDate.getMonth() + 1).toString().padStart(2, '0'));
  const [startYear, setStartYear] = useState(initialDate.getFullYear().toString());
  const [startHour, setStartHour] = useState(initialDate.getHours().toString().padStart(2, '0'));
  const [startMinute, setStartMinute] = useState(initialDate.getMinutes().toString().padStart(2, '0'));

  const generatePin = () => Math.floor(100000 + Math.random() * 900000).toString();

  const handleSet = async () => {
    Keyboard.dismiss(); 
    
    // 1. Validate Duration
    const h = parseInt(durationHours || '0', 10);
    const m = parseInt(durationMinutes || '0', 10);

    if (isNaN(h) || isNaN(m) || h < 0 || m < 0 || m >= 60) {
      Alert.alert('Invalid Duration', 'Please enter valid hours and minutes (0-59 for minutes).');
      return;
    }
    const durationMinutesTotal = h * 60 + m;
    if (durationMinutesTotal <= 0) {
      Alert.alert('Invalid Duration', 'Exam duration must be greater than 0 minutes.');
      return;
    }

    // 2. Validate Start Date/Time
    const day = parseInt(startDay, 10);
    const month = parseInt(startMonth, 10);
    const year = parseInt(startYear, 10);
    const hour = parseInt(startHour, 10);
    const minute = parseInt(startMinute, 10);

    if (isNaN(day) || isNaN(month) || isNaN(year) || isNaN(hour) || isNaN(minute)) {
      Alert.alert('Invalid Date/Time', 'Please enter valid numbers for all Date and Time fields.');
      return;
    }
    if (day < 1 || day > 31 || month < 1 || month > 12 || year < 2000 || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      Alert.alert('Invalid Date/Time', 'Please ensure Day (1-31), Month (1-12), Year (>=2000), Hour (0-23), and Minute (0-59) are valid.');
      return;
    }

    const startDate = new Date(year, month - 1, day, hour, minute, 0, 0);

    // Date validation check (e.g., Feb 30th will automatically roll over, this checks for that)
    if (startDate.getFullYear() !== year || startDate.getMonth() !== month - 1 || startDate.getDate() !== day) {
        Alert.alert('Invalid Date', 'The date you entered is not valid (e.g., February 30th).');
        return;
    }
    
    // Check if the start time is at least 1 minute in the future
    if (startDate.getTime() <= Date.now() + 60000) {
      Alert.alert('Invalid Start Time', 'Start time must be at least 1 minute in the future.');
      return;
    }
    
    // 3. Database Operation
    const generatedPin = generatePin();
    setLoading(true);

    try {
      // Optionally fetch subject/topic from the question set to store on the live session
      let subject: string | null = null;
      let topic: string | null = null;
      const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          Alert.alert('Error', 'You must be logged in to view your history.');
          return;
        }
      try {
        const { data: qsData, error: qsError } = await supabase
          .from('question_sets')
          .select('subject, topic')
          .eq('id', question_set_id)
          .single();
        if (!qsError && qsData) {
          subject = qsData.subject ?? null;
          topic = qsData.topic ?? null;
        }
      } catch (e) {
        // ignore metadata fetch errors
        console.warn('Failed to fetch question set metadata', e);
      }

      const { data: insertedSessions, error: insertError } = await supabase
        .from('live_sessions')
        .insert([
          {
            question_set_id,
            code: generatedPin,
            duration_minutes: durationMinutesTotal,
            start_time: startDate.toISOString(),
            created_at: new Date().toISOString(),
            user_id: user.id,
          },
        ])
        .select();

      if (insertError || !insertedSessions) {
        console.error('Insert error:', insertError);
        Alert.alert('Error', 'Could not create live session. Please try again.');
        return;
      }

      // Navigate to PIN generator with params
      router.push({
        pathname: '/pinGenerator',
        params: {
          question_set_id,
          duration_minutes: durationMinutesTotal.toString(),
          code: generatedPin,
          start_time: startDate.toISOString(),
        },
      });
    } catch (error: any) {
      console.error('Unexpected error:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TouchableWithoutFeedback
        onPress={() => {
          if (Platform.OS !== 'web') {
            Keyboard.dismiss?.();
          }
        }}
      >
        <View style={styles.innerContainer}>
          {/* Header Section */}
          <View style={styles.header}>
            <Text style={styles.heading}>Set Exam Details</Text>
          </View>

          {/* Content Card */}
          <View style={styles.card}>
            {/* --- Duration Setting --- */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionHeading}>Exam Duration</Text>
              </View>
              
              <View style={styles.timeContainer}>
                <View style={styles.timeInputContainer}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Hours</Text>
                    <View style={styles.inputWrapper}>
                      <TextInput
                        keyboardType="number-pad"
                        value={durationHours}
                        onChangeText={setDurationHours}
                        style={styles.input}
                        maxLength={2}
                        placeholder="0"
                        editable={!loading}
                      />
                      <Text style={styles.inputSuffix}>hrs</Text>
                    </View>
                  </View>

                  <Text style={styles.separator}>:</Text>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Minutes</Text>
                    <View style={styles.inputWrapper}>
                      <TextInput
                        keyboardType="number-pad"
                        value={durationMinutes}
                        onChangeText={setDurationMinutes}
                        style={styles.input}
                        maxLength={2}
                        placeholder="30"
                        editable={!loading}
                      />
                      <Text style={styles.inputSuffix}>mins</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Divider */}
            <View style={styles.divider} />

            {/* --- Date and Time Setting --- */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionHeading}>Start Date & Time</Text>
              </View>

              <View style={styles.dateTimeWrapper}>
                {/* Date Input Row */}
                <View style={styles.dateSection}>
                  <Text style={styles.subSectionLabel}>Date</Text>
                  <View style={styles.dateTimeRow}>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={styles.label}>Day</Text>
                      <View style={styles.inputWrapper}>
                        <TextInput
                          keyboardType="number-pad"
                          value={startDay}
                          onChangeText={setStartDay}
                          style={styles.inputSmall}
                          maxLength={2}
                          editable={!loading}
                          placeholder="DD"
                        />
                      </View>
                    </View>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={styles.label}>Month</Text>
                      <View style={styles.inputWrapper}>
                        <TextInput
                          keyboardType="number-pad"
                          value={startMonth}
                          onChangeText={setStartMonth}
                          style={styles.inputSmall}
                          maxLength={2}
                          editable={!loading}
                          placeholder="MM"
                        />
                      </View>
                    </View>
                    <View style={[styles.inputGroup, { flex: 1.4 }]}>
                      <Text style={styles.label}>Year</Text>
                      <View style={styles.inputWrapper}>
                        <TextInput
                          keyboardType="number-pad"
                          value={startYear}
                          onChangeText={setStartYear}
                          style={styles.inputSmall}
                          maxLength={4}
                          editable={!loading}
                          placeholder="YYYY"
                        />
                      </View>
                    </View>
                  </View>
                </View>

                {/* Time Input Row */}
                <View style={styles.timeSection}>
                  <Text style={styles.subSectionLabel}>Time (24h format)</Text>
                  <View style={styles.dateTimeRow}>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={styles.label}>Hour</Text>
                      <View style={styles.inputWrapper}>
                        <TextInput
                          keyboardType="number-pad"
                          value={startHour}
                          onChangeText={setStartHour}
                          style={styles.inputSmall}
                          maxLength={2}
                          editable={!loading}
                          placeholder="HH"
                        />
                      </View>
                    </View>
                    <Text style={styles.timeSeparator}>:</Text>
                    <View style={[styles.inputGroup, { flex: 1 }]}>
                      <Text style={styles.label}>Minute</Text>
                      <View style={styles.inputWrapper}>
                        <TextInput
                          keyboardType="number-pad"
                          value={startMinute}
                          onChangeText={setStartMinute}
                          style={styles.inputSmall}
                          maxLength={2}
                          editable={!loading}
                          placeholder="MM"
                        />
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </View>


          {/* Button */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.setButton, loading && styles.setButtonDisabled]}
              onPress={handleSet}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.setButtonText}>Generate Exam PIN</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#A8FBD3' 
  },
  innerContainer: { 
    flex: 1, 
    paddingTop: 60, 
    paddingHorizontal: 24, 
    alignItems: 'center' 
  },
  
  // Header Styles
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  heading: { 
    fontSize: 32, 
    fontWeight: '800', 
    color: 'black', 
    marginBottom: 8, 
    textAlign: 'center' 
  },
  subHeading: {
    fontSize: 16,
    color: 'rgba(220, 211, 211, 0.8)',
    textAlign: 'center',
    fontWeight: '500',
  },
  
  // Card Container
  card: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  
  // Section Styles
  section: {
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  sectionHeading: { 
    fontSize: 23, 
    fontWeight: '700', 
    color: '#1a1a1a', 
    flex: 1 
  },
  
  // Divider
  divider: {
    height: 1,
    backgroundColor: '#000000ff',
    marginVertical: 24,
    marginHorizontal: -8,
  },
  
  // Duration Styles
  timeContainer: { 
    width: '100%', 
    alignItems: 'center', 
  },
  timeInputContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    width: '100%' 
  },
  
  // Input Shared Styles
  inputGroup: { 
    alignItems: 'center', 
    flex: 1, 
    marginHorizontal: 4 
  },
  label: { 
    color: '#666', 
    fontSize: 13, 
    fontWeight: '600', 
    marginBottom: 8,
    textAlign: 'center',
  },
  inputWrapper: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#eaeaeaff', 
    borderRadius: 16, 
    paddingHorizontal: 12, 
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: '#f0f0f0',
    minHeight: 52,
  },
  input: { 
    fontSize: 22, 
    fontWeight: '700', 
    color: '#1a1a1a', 
    textAlign: 'center', 
    minWidth: 50, 
    padding: 4,
  },
  inputSmall: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#1a1a1a', 
    textAlign: 'center', 
    minWidth: 40, 
    padding: 4, 
    flex: 1 
  },
  inputSuffix: { 
    fontSize: 13, 
    color: '#888', 
    fontWeight: '600', 
    marginLeft: 4 
  },
  separator: { 
    paddingHorizontal: 16, 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#ccc', 
    marginTop: 25 
  },
  timeSeparator: { 
    paddingHorizontal: 12, 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#ccc', 
    marginTop: 25 
  },

  // Date/Time Specific Styles
  dateTimeWrapper: { 
    width: '100%', 
  },
  dateSection: {
    marginBottom: 20,
  },
  timeSection: {
    marginBottom: 8,
  },
  dateTimeRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    width: '100%', 
    gap: 8,
  },
  subSectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#888',
    marginBottom: 12,
    textAlign: 'center',
  },
  
  // Info Box
  infoBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    width: '100%',
  },
  infoText: {
    color: 'white',
    fontSize: 1,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
  },
  
  // Button Styles
  buttonContainer: { 
    width: '100%', 
    marginBottom: 30, 
    marginTop: 'auto',
    paddingBottom: 20,
  },
  setButton: { 
    backgroundColor: '#ffffff', 
    paddingVertical: 18, 
    borderRadius: 16, 
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  setButtonDisabled: { 
    opacity: 0.7 
  },
  setButtonText: { 
    color: '#4FB7B3', 
    fontWeight: '800', 
    fontSize: 18, 
    letterSpacing: 0.5 
  },
});