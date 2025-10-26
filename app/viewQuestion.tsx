import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';


type Question = {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  marks: number;
  neg_marks: number;
  image_url?: string;
};

export default function ViewQuestionsScreen() {
  const { question_set_id, subject, topic } = useLocalSearchParams<{
    question_set_id: string;
    subject: string;
    topic: string;
  }>();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('question_set_id', question_set_id);

      if (error) throw error;
      setQuestions(data);
    } catch (err: any) {
      console.error('Error fetching questions:', err.message);
      Alert.alert('Error', 'Could not load questions');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item, index }: { item: Question; index: number }) => (
    <View style={styles.card}>
      <Text style={styles.questionText}>
        Question {index + 1}:
      </Text>
      <Text style={styles.questionContent}>{item.question}</Text>

      {item.image_url ? (
        <Image
          source={{ uri: item.image_url }}
          style={styles.image}
          resizeMode="contain"
        />
      ) : null}

      {item.options?.map((option, idx) => (
        <Text
          key={idx}
          style={[
            styles.option,
            idx === item.correct_index && styles.correctOption,
          ]}
        >
          {idx + 1}. {option}
        </Text>
      ))}

      <Text style={styles.marks}>Marks: {item.marks}</Text>
      <Text style={styles.negMarks}>Negative Marks: {item.neg_marks}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>📘 {subject} - {topic}</Text>
      {loading ? (
        <ActivityIndicator size="large" color="#000" />
      ) : (
        <FlatList
          data={questions}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#A8FBD3',
  },
  heading: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#F7F7F7',
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  questionText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  questionContent: {
    fontSize: 18,
    marginBottom: 8,
    color: '#333',
    fontWeight: 'bold',
  },
  option: {
    fontSize: 14,
    marginBottom: 4,
    color: '#333',
  },
  correctOption: {
    color: 'green',
    fontWeight: 'bold',
  },
  marks: {
    marginTop: 8,
    fontSize: 14,
    color: '#222',
  },
  negMarks: {
    fontSize: 14,
    color: '#B22222',
  },
  image: {
    width: '100%',
    height: 180,
    marginVertical: 10,
    borderRadius: 8,
    backgroundColor: '#eee',
  },
});
