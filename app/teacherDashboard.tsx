import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Animated, Modal, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function ControlPanelScreen() {
  const router = useRouter();
  const [isProfileVisible, setIsProfileVisible] = useState(false);
  const [userProfile, setUserProfile] = useState<{
    name?: string;
    email?: string;
  } | null>(null);
  const slideAnim = useState(new Animated.Value(-300))[0];


  const loadUserProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/entry');
        return;
      }
      const meta = (user.user_metadata ?? (user as any).raw_user_meta_data) as any;
      const fullName =
        meta?.full_name || meta?.fullName || meta?.name ||
        [meta?.first_name, meta?.last_name].filter(Boolean).join(' ') ||
        (user.email ? user.email.split('@')[0] : 'Teacher');

      setUserProfile({
        name: fullName,
        email: user.email ?? undefined,
      });
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  useEffect(() => {
    loadUserProfile();
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        router.replace('/entry');
      } else if (event === 'SIGNED_IN') {
        loadUserProfile();
      }
    });

    return () => {
      try {
        (listener as any)?.subscription?.unsubscribe?.();
      } catch {}
    };
  }, []);

  const openProfile = () => {
    loadUserProfile();
    setIsProfileVisible(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeProfile = () => {
    Animated.timing(slideAnim, {
      toValue: -300,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setIsProfileVisible(false);
    });
  };

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        Alert.alert('Logout failed', error.message);
        return;
      }
      closeProfile();
      router.replace('/entry');
    } catch (err: any) {
      Alert.alert('Logout error', err?.message || String(err));
    }
  };
  const handleHistory = () => {
    closeProfile();
    router.push('/history'); 
  };

  return (
    <View style={styles.container}>

      <TouchableOpacity
        accessibilityLabel="Profile menu"
        accessibilityHint="Opens profile menu"
        style={styles.hamburger}
        onPress={openProfile}
      >
        <View style={styles.bar} />
        <View style={styles.bar} />
        <View style={styles.bar} />
      </TouchableOpacity>

      <Text style={styles.heading}>Teacher's Panel</Text>

      <TouchableOpacity style={styles.button} onPress={() => router.push('/questionLand')}>
        <Text style={styles.buttonText}>Create Quiz</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={() => router.push('/library')}>
        <Text style={styles.buttonText}>Library</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={() => router.push('/liveExam')}>
        <Text style={styles.buttonText}>Take Exam</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={() => router.push('/leaderboard')}>
        <Text style={styles.buttonText}>Leaderboard</Text>
      </TouchableOpacity>


      <Modal
        visible={isProfileVisible}
        transparent={true}
        animationType="none"
        onRequestClose={closeProfile}
      >
        <TouchableWithoutFeedback onPress={closeProfile}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>
        
        <Animated.View 
          style={[
            styles.profilePanel,
            {
              transform: [{ translateX: slideAnim }]
            }
          ]}
        >
          <View style={styles.profileHeader}>
            <Text style={styles.profileTitle}>Profile</Text>
            <TouchableOpacity onPress={closeProfile} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.profileContent}>
            
            <View style={styles.profileIcon}>
              <Text style={styles.profileIconText}>
                {userProfile?.name?.charAt(0) || 'T'}
              </Text>
            </View>

            
            <Text style={styles.userName}>
              {userProfile?.name || 'Teacher'}
            </Text>
            <Text style={styles.userEmail}>
              {userProfile?.email || 'teacher@example.com'}
            </Text>

            <TouchableOpacity 
              style={[styles.logoutButton, { backgroundColor: '#007BFF', marginBottom: 15 }]} 
              onPress={handleHistory}
            >
              <Text style={styles.logoutButtonText}>History</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.logoutButton} 
              onPress={handleLogout}
            >
              <Text style={styles.logoutButtonText}>Log Out</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#A8FBD3',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  heading: {
  fontSize: 48,
  fontFamily: 'Fruktur', // make sure this font is loaded
  fontWeight: 'bold',
  color: '#000000',
  marginBottom: 40,
  textAlign: 'center', // centers text horizontally
},
  hamburger: {
    position: 'absolute',
    top: 48,
    left: 20,
    width: 40,
    height: 28,
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 4,
    zIndex: 1,
  },
  bar: {
    width: '100%',
    height: 3,
    backgroundColor: '#000',
    borderRadius: 2,
  },
  button: {
    backgroundColor: '#ffffff',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 8,
    marginVertical: 10,
    width: '80%',
    alignItems: 'center',
  },
  buttonText: {
    color: '#000000',
    fontSize: 18,
    fontWeight: 'bold',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  profilePanel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 280,
    backgroundColor: '#ffffff',
    borderRightWidth: 1,
    borderRightColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: {
      width: 2,
      height: 0,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  profileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#f8f8f8',
  },
  profileTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000000',
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 30,
    color: '#000000',
    fontWeight: 'bold',
  },
  profileContent: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  profileIcon: {
    width: 80,
    height: 80,
    borderRadius: 90,
    backgroundColor: '#4FB7B3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  profileIconText: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 10,
    textAlign: 'center',
  },
  userEmail: {
    fontSize: 16,
    color: '#000',
    marginBottom: 40,
    textAlign: 'center',
  },
  logoutButton: {
    backgroundColor: '#FF4136',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});