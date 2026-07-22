// src/screens/HomeScreen.js
import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  FlatList, ActivityIndicator, Image 
} from 'react-native';
import { buscarCotacao } from '../services/api';
import { obterFavoritos, salvarFavorito, removerFavorito } from '../services/storage';

export default function HomeScreen({ navigation }) {
  const [busca, setBusca] = useState('');
  const [cotacaoAtual, setCotacaoAtual] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [favoritos, setFavoritos] = useState([]);

  useEffect(() => {
    carregarFavoritos();
  }, []);

  const carregarFavoritos = async () => {
    const favs = await obterFavoritos();
    setFavoritos(favs);
  };

  const handleBuscar = async (tickerParaBuscar) => {
    const t = tickerParaBuscar || busca;
    if (!t) return;
    
    setCarregando(true);
    const resultado = await buscarCotacao(t.trim());
    setCotacaoAtual(resultado);
    setCarregando(false);
  };

  const toggleFavorito = async (symbol) => {
    if (favoritos.includes(symbol)) {
      await removerFavorito(symbol);
    } else {
      await salvarFavorito(symbol);
    }
    carregarFavoritos();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>InvestMind 📈</Text>

      {/* Campo de Busca */}
      <View style={styles.buscaBox}>
        <TextInput
          style={styles.input}
          placeholder="Digite o ticker (ex: MGLU3)..."
          value={busca}
          onChangeText={setBusca}
          autoCapitalize="characters"
        />
        <TouchableOpacity style={styles.botaoBusca} onPress={() => handleBuscar()}>
          <Text style={styles.textoBotao}>Buscar</Text>
        </TouchableOpacity>
      </View>

      {carregando && <ActivityIndicator size="large" color="#0066CC" style={{ marginVertical: 20 }} />}

      {/* Card da Cotação Buscada */}
      {cotacaoAtual && !carregando && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            {cotacaoAtual.logourl && (
              <Image source={{ uri: cotacaoAtual.logourl }} style={styles.logo} />
            )}
            <View>
              <Text style={styles.ticker}>{cotacaoAtual.symbol}</Text>
              <Text style={styles.nomeEmpresa}>{cotacaoAtual.shortName}</Text>
            </View>
          </View>

          <Text style={styles.preco}>R$ {cotacaoAtual.regularMarketPrice?.toFixed(2)}</Text>
          <Text style={[
            styles.variacao, 
            { color: cotacaoAtual.regularMarketChangePercent >= 0 ? '#00875A' : '#DE350B' }
          ]}>
            {cotacaoAtual.regularMarketChangePercent >= 0 ? '▲' : '▼'} {cotacaoAtual.regularMarketChangePercent?.toFixed(2)}%
          </Text>

          <View style={styles.acoesCard}>
            <TouchableOpacity 
              style={[styles.btnAcao, styles.btnFav]} 
              onPress={() => toggleFavorito(cotacaoAtual.symbol)}
            >
              <Text style={styles.txtAcao}>
                {favoritos.includes(cotacaoAtual.symbol) ? '★ Favorito' : '☆ Salvar'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.btnAcao, styles.btnAlerta]}
              onPress={() => navigation.navigate('CriarAlerta', { ticker: cotacaoAtual.symbol, precoAtual: cotacaoAtual.regularMarketPrice })}
            >
              <Text style={styles.txtAcao}>🔔 Criar Alerta</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Lista de Favoritos Rapidamente Acessíveis */}
      <Text style={styles.subtitulo}>Seus Favoritos</Text>
      <FlatList
        data={favoritos}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.chip} onPress={() => handleBuscar(item)}>
            <Text style={styles.chipTexto}>{item}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#F4F6F8', paddingTop: 50 },
  titulo: { fontSize: 28, fontWeight: 'bold', color: '#172B4D', marginBottom: 20 },
  subtitulo: { fontSize: 18, fontWeight: '600', color: '#172B4D', marginTop: 25, marginBottom: 10 },
  buscaBox: { flexDirection: 'row', marginBottom: 15 },
  input: { flex: 1, backgroundColor: '#FFF', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#DFE1E6', fontSize: 16 },
  botaoBusca: { backgroundColor: '#0052CC', padding: 12, borderRadius: 8, marginLeft: 8, justifyContent: 'center' },
  textoBotao: { color: '#FFF', fontWeight: 'bold' },
  card: { backgroundColor: '#FFF', padding: 20, borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  logo: { width: 40, height: 40, borderRadius: 20, marginRight: 12 },
  ticker: { fontSize: 20, fontWeight: 'bold', color: '#091E42' },
  nomeEmpresa: { color: '#5E6C84', fontSize: 14 },
  preco: { fontSize: 32, fontWeight: 'bold', color: '#091E42', marginVertical: 5 },
  variacao: { fontSize: 16, fontWeight: '600', marginBottom: 15 },
  acoesCard: { flexDirection: 'row', justifyContent: 'space-between' },
  btnAcao: { flex: 1, padding: 10, borderRadius: 6, alignItems: 'center', marginHorizontal: 4 },
  btnFav: { backgroundColor: '#FFAB00' },
  btnAlerta: { backgroundColor: '#0052CC' },
  txtAcao: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  chip: { backgroundColor: '#EBECF0', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, marginRight: 8, height: 40 },
  chipTexto: { fontWeight: 'bold', color: '#172B4D' }
});