import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function ForgotPasswordScreen() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);

    const handlePasswordReset = async () => {
        if (!email) {
            Alert.alert('Error', 'Please enter your email address.');
            return;
        }

        setLoading(true);

        // Supabase function for sending a password reset email
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            // OPTIONAL: You can redirect the user to a specific page after clicking the email link
            // redirectTo: 'https://your-app-url.com/reset-password', 
        });

        setLoading(false);

        if (error) {
            Alert.alert('Reset Failed', error.message);
        } else {
            Alert.alert(
                'Check Your Email',
                'If an account with that email exists, a password recovery link has been sent to it. Please check your spam folder too.'
            );
            // After successful request, navigate back to the login screen
            router.back();
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <Text style={styles.heading}>Reset Your Password</Text>
                <Text style={styles.subtext}>
                    Enter the email address you used to register. We'll send you a link to reset your password.
                </Text>

                <TextInput
                    style={styles.input}
                    placeholder="Email Address"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                    editable={!loading}
                />

                <TouchableOpacity style={styles.button} onPress={handlePasswordReset} disabled={loading}>
                    <Text style={styles.buttonText}>
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <Text style={styles.backButtonText}>
                        Back to Login
                    </Text>
                </TouchableOpacity>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 30,
        backgroundColor: '#FF4136', // Use the same background color for consistency
    },
    scroll: {
        padding: 24,
        paddingTop: 100,
    },
    heading: {
        fontSize: 30,
        fontWeight: 'bold',
        color: '#000',
        textAlign: 'center',
        marginBottom: 8,
        fontFamily: 'Fruktur'
    },
    subtext: {
        textAlign: 'center',
        color: '#000',
        marginBottom: 40,
        fontSize: 16,
    },
    input: {
        backgroundColor: '#FFB6B6',
        padding: 12,
        borderRadius: 10,
        marginVertical: 10,
    },
    button: {
        backgroundColor: '#000',
        padding: 14,
        borderRadius: 10,
        marginTop: 20,
        alignItems: 'center',
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    backButton: {
        marginTop: 20,
        alignItems: 'center',
    },
    backButtonText: {
        color: '#000',
        fontWeight: 'bold',
        fontSize: 16,
        textDecorationLine: 'underline',
    }
});