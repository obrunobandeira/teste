import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

interface ImageItem {
  id: string;
  uri: string;
  name: string;
}

export default function HomeScreen() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [converting, setConverting] = useState(false);

  const pickImages = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        Alert.alert(
          'Permissão Necessária',
          'Precisamos de permissão para acessar suas fotos.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (!result.canceled) {
        const newImages = result.assets.map((asset, index) => ({
          id: `${Date.now()}-${index}`,
          uri: asset.uri,
          name: asset.fileName || `Imagem ${images.length + index + 1}`,
        }));
        
        setImages(prev => [...prev, ...newImages]);
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível selecionar as imagens.');
      console.error(error);
    }
  };

  const takePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      
      if (!permissionResult.granted) {
        Alert.alert(
          'Permissão Necessária',
          'Precisamos de permissão para usar a câmera.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 1,
      });

      if (!result.canceled) {
        const newImage: ImageItem = {
          id: `${Date.now()}`,
          uri: result.assets[0].uri,
          name: `Foto ${images.length + 1}`,
        };
        
        setImages(prev => [...prev, newImage]);
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível tirar a foto.');
      console.error(error);
    }
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const clearAll = () => {
    Alert.alert(
      'Limpar Todas',
      'Deseja remover todas as imagens?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Limpar', 
          style: 'destructive',
          onPress: () => setImages([])
        },
      ]
    );
  };

  const convertToPdf = async () => {
    if (images.length === 0) {
      Alert.alert('Atenção', 'Adicione pelo menos uma imagem!');
      return;
    }

    setConverting(true);

    try {
      // Criar HTML com as imagens
      const imagesHtml = await Promise.all(
        images.map(async (img, index) => {
          try {
            const base64 = await FileSystem.readAsStringAsync(img.uri, {
              encoding: FileSystem.EncodingType.Base64,
            });
            
            // Detectar tipo de imagem
            const imageType = img.uri.toLowerCase().includes('.png') ? 'png' : 'jpeg';
            
            return `
              <div class="page">
                <img src="data:image/${imageType};base64,${base64}" />
              </div>
            `;
          } catch (error) {
            console.error('Erro ao processar imagem:', error);
            return '';
          }
        })
      );

      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              @page {
                size: A4;
                margin: 0;
              }
              * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
              }
              body {
                margin: 0;
                padding: 0;
              }
              .page {
                width: 100%;
                height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
                page-break-after: always;
              }
              .page:last-child {
                page-break-after: avoid;
              }
              img {
                max-width: 100%;
                max-height: 100%;
                object-fit: contain;
                display: block;
              }
            </style>
          </head>
          <body>
            ${imagesHtml.join('')}
          </body>
        </html>
      `;

      // Gerar PDF
      const { uri } = await Print.printToFileAsync({ html });

      // Compartilhar ou salvar o PDF
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Salvar PDF',
          UTI: 'com.adobe.pdf',
        });
        Alert.alert('Sucesso!', 'PDF criado com sucesso!');
      } else {
        Alert.alert(
          'PDF Criado',
          `PDF salvo em: ${uri}`,
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível criar o PDF.');
      console.error(error);
    } finally {
      setConverting(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="document-text" size={40} color="#fff" />
        </View>
        <ThemedText type="title" style={styles.title}>
          Conversor para PDF
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Converta suas imagens em um único arquivo PDF
        </ThemedText>
      </ThemedView>

      <ThemedView style={styles.content}>
        {/* Botões de Ação */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.primaryButton]} 
            onPress={pickImages}
          >
            <Ionicons name="images" size={24} color="#fff" />
            <ThemedText style={styles.buttonText}>
              Adicionar Fotos
            </ThemedText>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.secondaryButton]} 
            onPress={takePhoto}
          >
            <Ionicons name="camera" size={24} color="#fff" />
            <ThemedText style={styles.buttonText}>
              Tirar Foto
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Lista de Imagens */}
        {images.length > 0 && (
          <ThemedView style={styles.imagesSection}>
            <View style={styles.imagesSectionHeader}>
              <ThemedText type="subtitle">
                Imagens ({images.length})
              </ThemedText>
              <TouchableOpacity onPress={clearAll}>
                <Ionicons name="trash" size={24} color="#ef4444" />
              </TouchableOpacity>
            </View>

            <View style={styles.imagesGrid}>
              {images.map((img, index) => (
                <View key={img.id} style={styles.imageCard}>
                  <Image
                    source={{ uri: img.uri }}
                    style={styles.imagePreview}
                    contentFit="cover"
                  />
                  <View style={styles.imageNumber}>
                    <ThemedText style={styles.imageNumberText}>
                      #{index + 1}
                    </ThemedText>
                  </View>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeImage(img.id)}
                  >
                    <Ionicons name="close-circle" size={28} color="#ef4444" />
                  </TouchableOpacity>
                  <View style={styles.imageName}>
                    <ThemedText style={styles.imageNameText} numberOfLines={1}>
                      {img.name}
                    </ThemedText>
                  </View>
                </View>
              ))}
            </View>
          </ThemedView>
        )}

        {/* Botão Converter */}
        {images.length > 0 && (
          <TouchableOpacity
            style={[styles.convertButton, converting && styles.convertButtonDisabled]}
            onPress={convertToPdf}
            disabled={converting}
          >
            {converting ? (
              <>
                <ActivityIndicator color="#fff" />
                <ThemedText style={styles.convertButtonText}>
                  Convertendo...
                </ThemedText>
              </>
            ) : (
              <>
                <Ionicons name="download" size={24} color="#fff" />
                <ThemedText style={styles.convertButtonText}>
                  Converter para PDF
                </ThemedText>
              </>
            )}
          </TouchableOpacity>
        )}

        {/* Estado Vazio */}
        {images.length === 0 && (
          <ThemedView style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="image" size={60} color="#9ca3af" />
            </View>
            <ThemedText type="subtitle" style={styles.emptyTitle}>
              Nenhuma imagem adicionada
            </ThemedText>
            <ThemedText style={styles.emptyText}>
              Adicione fotos da galeria ou tire uma foto para começar
            </ThemedText>
          </ThemedView>
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 24,
    paddingTop: 60,
    backgroundColor: '#6366f1',
    alignItems: 'center',
  },
  headerIcon: {
    backgroundColor: '#4f46e5',
    padding: 16,
    borderRadius: 20,
    marginBottom: 16,
  },
  title: {
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    color: '#e0e7ff',
    textAlign: 'center',
  },
  content: {
    padding: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#6366f1',
  },
  secondaryButton: {
    backgroundColor: '#8b5cf6',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  imagesSection: {
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
  },
  imagesSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageCard: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#f3f4f6',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  imageNumber: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#6366f1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  imageNumberText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  removeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#fff',
    borderRadius: 14,
  },
  imageName: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 8,
  },
  imageNameText: {
    color: '#fff',
    fontSize: 12,
  },
  convertButton: {
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 12,
    gap: 12,
    marginBottom: 24,
  },
  convertButtonDisabled: {
    opacity: 0.6,
  },
  convertButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
    borderRadius: 12,
  },
  emptyIcon: {
    backgroundColor: '#f3f4f6',
    padding: 24,
    borderRadius: 50,
    marginBottom: 16,
  },
  emptyTitle: {
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.7,
  },
});