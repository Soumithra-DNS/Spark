import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RadioButton } from 'react-native-paper';
import { supabase } from '../lib/supabase';

type Question = {
  id: string;
  question: string;
  options: string[];
  correct_index: number | null;
  marks: number | null;
  neg_marks: number | null;
  image_url: string | null;
  marks_str?: string | null;
  neg_marks_str?: string | null;
};

export default function EditQuestion() {
  const { question_set_id, subject, topic } = useLocalSearchParams();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchQuestions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .eq('question_set_id', question_set_id)
      .order('created_at', { ascending: true });

    if (error) {
      Alert.alert('Error fetching questions');
      console.log('Fetch error:', error);
    } else if (data) {
      setQuestions(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const pickImage = async (index: number) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Media library permission is required to pick images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const newQuestions = [...questions];
      newQuestions[index].image_url = result.assets[0].uri;
      setQuestions(newQuestions);
    }
  };

  const addNewQuestionForm = () => {
    const newQuestion: Question = {
      id: `temp-${Date.now()}`,
      question: '',
      options: ['', '', '', ''],
      correct_index: 0,
      marks: 1,
      neg_marks: 0,
      image_url: null,
    };
    setQuestions([...questions, newQuestion]);
  };

  const uploadImage = async (uri: string) => {
    const originalName = uri.split('/').pop() || `image_${Date.now()}.jpg`;
    const filePath = `questions/${Date.now()}_${originalName}`;

    const response = await fetch(uri);
    if (!response.ok) throw new Error('Failed to fetch file for upload');
    const arrayBuffer = await response.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from('questions')
      .upload(filePath, uint8Array, {
        contentType: response.headers.get('Content-Type') || 'image/jpeg',
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const publicUrlResult = supabase.storage
      .from('questions')
      .getPublicUrl(filePath);

    if (!publicUrlResult || !publicUrlResult.data || !publicUrlResult.data.publicUrl) {
      throw new Error('Failed to get public URL');
    }

    return publicUrlResult.data.publicUrl;
  };

  const saveQuestion = async (index: number) => {
    const q = questions[index];

    if (!q.question || q.options.includes('') || q.correct_index === null) {
      Alert.alert('Please fill all fields');
      return;
    }

    const parseNum = (s?: string | null, fallback?: number | null) => {
      if (s === undefined || s === null) return fallback ?? null;
      const trimmed = s.trim();
      if (trimmed === '') return null;
      const normalized = trimmed.replace(',', '.');
      const parsed = parseFloat(normalized);
      return isNaN(parsed) ? null : parsed;
    };

    const marksVal = parseNum(q.marks_str, q.marks);
    const negMarksVal = parseNum(q.neg_marks_str, q.neg_marks);

    if (marksVal === null || negMarksVal === null) {
      Alert.alert('Invalid Mark', 'Marks and Negative Marks must be valid numbers (e.g., 1 or 0.5).');
      return;
    }

    setLoading(true);
    try {
      let imageUrl = q.image_url;

      if (imageUrl?.startsWith('file://')) {
        imageUrl = await uploadImage(imageUrl);
      }

      if (q.id.startsWith('temp-')) {
        const { data, error } = await supabase
          .from('questions')
          .insert({
            question_set_id,
            question: q.question,
            options: q.options,
            correct_index: q.correct_index,
            marks: marksVal,
            neg_marks: negMarksVal,
            image_url: imageUrl,
          })
          .select()
          .single();

        if (error) throw error;

        const updated = [...questions];
        updated[index] = {
          ...data,
          marks_str: data.marks != null ? String(data.marks) : '',
          neg_marks_str: data.neg_marks != null ? String(data.neg_marks) : '',
        };
        setQuestions(updated);
        Alert.alert('Question added');
      } else {
        const { error } = await supabase
          .from('questions')
          .update({
            question: q.question,
            options: q.options,
            correct_index: q.correct_index,
            marks: marksVal,
            neg_marks: negMarksVal,
            image_url: imageUrl,
          })
          .eq('id', q.id);

        if (error) throw error;

        const updated = [...questions];
        updated[index].marks = marksVal;
        updated[index].neg_marks = negMarksVal;
        updated[index].marks_str = marksVal != null ? String(marksVal) : '';
        updated[index].neg_marks_str = negMarksVal != null ? String(negMarksVal) : '';
        setQuestions(updated);
      }
    } catch (err: any) {
      console.log('Save error:', err.message);
      Alert.alert('Save failed');
    } finally {
      setLoading(false);
    }
  };

  const deleteQuestion = async (index: number) => {
    const q = questions[index];

    setLoading(true);
    try {
      if (q.id.startsWith('temp-')) {
        const updated = [...questions];
        updated.splice(index, 1);
        setQuestions(updated);
        return;
      }

      const { error } = await supabase.from('questions').delete().eq('id', q.id);
      if (error) throw error;

      const updated = [...questions];
      updated.splice(index, 1);
      setQuestions(updated);
    } catch (err: any) {
      Alert.alert('Delete failed');
      console.log('Delete error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <Text style={styles.heading}>Edit Questions</Text>
      <Text style={styles.subheading}>
        {subject} - {topic}
      </Text>

      {questions.map((q, idx) => (
        <View key={q.id} style={styles.card}>
          <Text style={styles.blockTitle}>Question {idx + 1}</Text>

          <TextInput
            style={styles.input}
            placeholder="Question"
            value={q.question}
            onChangeText={(text) => {
              const updated = [...questions];
              updated[idx].question = text;
              setQuestions(updated);
            }}
          />

          <TouchableOpacity
            style={[styles.uploadButton, loading && { opacity: 0.6 }]}
            onPress={() => pickImage(idx)}
            disabled={loading}
          >
            <Text style={styles.uploadText}>Upload/Change Image</Text>
          </TouchableOpacity>

          {q.image_url && <Image source={{ uri: q.image_url }} style={styles.preview} />}

          <Text style={styles.label}>Options:</Text>
          <RadioButton.Group
            onValueChange={(value) => {
              const updated = [...questions];
              updated[idx].correct_index = parseInt(value);
              setQuestions(updated);
            }}
            value={q.correct_index !== null ? q.correct_index.toString() : '0'}
          >
            {q.options.map((opt, i) => (
              <View key={i} style={styles.optionRow}>
                <RadioButton value={i.toString()} />
                <TextInput
                  style={styles.optionInput}
                  value={opt}
                  onChangeText={(text) => {
                    const updated = [...questions];
                    updated[idx].options[i] = text;
                    setQuestions(updated);
                  }}
                />
              </View>
            ))}
          </RadioButton.Group>

          <View style={styles.markRow}>
            <View style={styles.markContainer}>
              <Text>Marks</Text>
              <TextInput
                style={styles.marksInput}
                value={q.marks_str ?? (q.marks !== null ? q.marks.toString() : '')}
                onChangeText={(text) => {
                  const updated = [...questions];
                  updated[idx].marks_str = text;
                  setQuestions(updated);
                }}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.markContainer}>
              <Text>Neg. Mark</Text>
              <TextInput
                style={styles.marksInput}
                value={q.neg_marks_str ?? (q.neg_marks !== null ? q.neg_marks.toString() : '')}
                onChangeText={(text) => {
                  const updated = [...questions];
                  updated[idx].neg_marks_str = text;
                  setQuestions(updated);
                }}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.deleteBtn, loading && { opacity: 0.6 }]}
              onPress={() => deleteQuestion(idx)}
              disabled={loading}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Feather name="trash-2" size={20} color="white" />
                <Text style={styles.buttonText}> Delete</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, loading && { opacity: 0.6 }]}
              onPress={() => saveQuestion(idx)}
              disabled={loading}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Feather name="upload-cloud" size={24} color="white" />
                <Text style={styles.buttonText}> Update</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <TouchableOpacity
        style={[styles.addNewBtn, loading && { opacity: 0.6 }]}
        onPress={addNewQuestionForm}
        disabled={loading}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Feather name="plus" size={20} color="black" />
          <Text style={{ fontWeight: 'bold', marginLeft: 8 }}> Add New Question</Text>
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 50,
    paddingHorizontal: 20,
    paddingTop: 60,
    backgroundColor: '#A8FBD3',
  },
  heading: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  subheading: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  card: {
    marginBottom: 40,
    borderBottomWidth: 1,
    paddingBottom: 20,
  },
  blockTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#DDF4E7',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 45,
    marginBottom: 15,
  },
  uploadButton: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  uploadText: {
    color: '#333',
    fontWeight: 'bold',
  },
  preview: {
    height: 150,
    resizeMode: 'contain',
    marginBottom: 10,
  },
  label: {
    fontWeight: 'bold',
    marginBottom: 5,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  optionInput: {
    backgroundColor: 'white',
    borderRadius: 10,
    flex: 1,
    height: 40,
    paddingHorizontal: 10,
  },
  markRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  markContainer: {
    flex: 1,
    marginHorizontal: 5,
  },
  marksInput: {
    backgroundColor: 'white',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
    marginTop: 5,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  deleteBtn: {
    backgroundColor: '#000000',
    padding: 12,
    borderRadius: 10,
    flex: 0.45,
    alignItems: 'center',
  },
  saveBtn: {
    backgroundColor: '#00b300',
    padding: 12,
    borderRadius: 10,
    flex: 0.45,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  addNewBtn: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
});