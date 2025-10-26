import { useFonts } from 'expo-font';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function Leaderboard() {
  const [pin, setPin] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    'Fruktur': require('../assets/fonts/Fruktur.ttf'),
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#56e0e0" />
      </View>
    );
  }

  const handleStart = async () => {
    const trimmed = pin.trim();
    if (!trimmed) {
      Alert.alert('Please enter a pin');
      return;
    }

    setIsLoading(true);

    try {
      
      router.push({ 
        pathname: '/ranking', 
        params: { 
          pin, 
        } 
      });
    } catch (err) {
      console.error('Unexpected error in handleStart', err);
      Alert.alert('Unexpected error', String(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Spark</Text>

      <View style={styles.body}>
        <TextInput
          style={styles.input}
          placeholder="Enter Exam Pin"
          placeholderTextColor="#888"
          value={pin}
          onChangeText={setPin}
          keyboardType="numeric"
          editable={!isLoading}
        />

        <TouchableOpacity 
          style={styles.startButton} 
          onPress={handleStart} 
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="black" />
          ) : (
            <Text style={styles.startText}>Show</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#A8FBD3',
    alignItems: 'center',
    paddingTop: 80,
  },
  heading: {
    fontSize: 72,
    fontFamily: 'Fruktur',
  },
  body: {
    marginTop: 150,
    width: '90%',
    alignItems: 'center',
  },
  input: {
    width: '100%',
    backgroundColor: 'white',
    borderRadius: 8,
    paddingVertical: 20,
    paddingHorizontal: 16,
    fontSize: 18,
    marginBottom: 20,
    color: 'black',
    direction: 'ltr',
    writingDirection: 'ltr' 
  },
  startButton: {
    backgroundColor: 'white',
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 6,
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'black',
    fontFamily: 'Fruktur',
  },
});