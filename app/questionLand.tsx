import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function CreateQuizScreen() {
  const router = useRouter();
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [id, setId] = useState('');
  const [loading, setLoading] = useState(false);

  const handleProceed = async () => {
  if (subject.trim() === '' || topic.trim() === '') {
    Alert.alert('Please fill in both fields.');
    return;
  }

  setLoading(true);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    setLoading(false);
    Alert.alert('Authentication error', userError?.message || 'User not found');
    return;
  }

  const { data, error: insertError } = await supabase
    .from('question_sets')
    .insert([
      {
        subject,
        topic,
        user_id: user.id,
      },
    ])
    .select()
    .single();

  setLoading(false);

  if (insertError) {
    Alert.alert('Error', insertError.message);
  } else {
      // console.log(data.id);
	setId(data.id);
    router.push({
      pathname: '/createQuestion',
      params: {
        subject,
        topic,
    	question_set_id: data.id,
      },
    });
//     console.log(data.id);
  }
};


  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Create Quiz</Text>

      <Text style={styles.label}>Subject Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter subject name"
        value={subject}
        onChangeText={setSubject}
      />

      <Text style={styles.label}>Topic Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter topic name"
        value={topic}
        onChangeText={setTopic}
      />

      <TouchableOpacity style={styles.button} onPress={handleProceed} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Saving...' : 'Proceed'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#A8FBD3',
    padding: 24,
    justifyContent: 'center',
  },
  heading: {
    fontSize: 48,
    fontFamily: 'Fruktur',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 40,
    color: '#000000',
  },
  label: {
    fontSize: 16,
    color: '#000000',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    height: 48,
    borderColor: '#999',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    color: '#888',
  },
  button: {
    backgroundColor: '#000',
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 30,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 18,
  },
});
