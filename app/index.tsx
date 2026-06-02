import React, { useState } from "react";
import { Button, Image, StyleSheet, Text, View, ScrollView, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";

import { supabase } from "../lib/supabase";

export default function Index() {
  const [image, setImage] = useState<string | null>(null);

  const [latitude, setLatitude] =
    useState<number | null>(null);

  const [longitude, setLongitude] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(false);

  const openCamera = async () => {
    try {
      const cameraPermission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!cameraPermission.granted) {
        Alert.alert(
          "Permission",
          "Camera permission denied"
        );
        return;
      }

      const locationPermission =
        await Location.requestForegroundPermissionsAsync();

      if (locationPermission.status !== "granted") {
        Alert.alert(
          "Permission",
          "Location permission denied"
        );
        return;
      }

      const result =
        await ImagePicker.launchCameraAsync({
          quality: 1,
          allowsEditing: false,
        });

      if (!result.canceled) {
        const imageUri = result.assets[0].uri;

        setImage(imageUri);

        const location =
          await Location.getCurrentPositionAsync({});

        setLatitude(location.coords.latitude);
        setLongitude(location.coords.longitude);
      }
    } catch (error) {
      console.log(error);
      Alert.alert("Error", "Failed to open camera");
    }
  };

  const uploadToSupabase = async () => {
    if (!image) {
      Alert.alert("Error", "Take a photo first");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(image);
      const arrayBuffer =
        await response.arrayBuffer();

      const fileName =
        Date.now().toString() + ".jpg";

      const { error: uploadError } =
        await supabase.storage
          .from("photos")
          .upload(fileName, arrayBuffer, {
            contentType: "image/jpeg",
          });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from("photos")
        .getPublicUrl(fileName);

      const imageUrl = data.publicUrl;

      const { error: insertError } =
        await supabase
          .from("photos")
          .insert([
            {
              image_url: imageUrl,
              latitude,
              longitude,
            },
          ]);

      if (insertError) {
        throw insertError;
      }

      Alert.alert(
        "Success",
        "Photo uploaded to Supabase!"
      );

      console.log({
        imageUrl,
        latitude,
        longitude,
      });
    } catch (error: any) {
      console.log(error);

      Alert.alert(
        "Upload Failed",
        error?.message || "Unknown error"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
    >
      <Text style={styles.title}>
        Week 11 - Aryaka Alif (96731)
        Camera + Location + Supabase
      </Text>

      <View style={styles.button}>
        <Button
          title="Take Photo"
          onPress={openCamera}
        />
      </View>

      {image && (
        <>
          <Image
            source={{ uri: image }}
            style={styles.image}
          />

          <Text style={styles.text}>
            Latitude: {latitude}
          </Text>

          <Text style={styles.text}>
            Longitude: {longitude}
          </Text>

          <View style={styles.button}>
            <Button
              title={
                loading
                  ? "Uploading..."
                  : "Upload To Supabase"
              }
              onPress={uploadToSupabase}
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    alignItems: "center",
  },

  text: {
    marginTop: 5,
    fontSize: 16,
  },

  button: {
    width: 250,
    marginVertical: 10,
  },

  image: {
    width: 300,
    height: 300,
    marginTop: 20,
    marginBottom: 20,
    borderRadius: 10,
  },
});