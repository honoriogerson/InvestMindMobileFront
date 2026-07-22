// src/screens/AlertsScreen.js
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  Platform
} from 'react-native';
import { listarAlertas, criarAlerta, deletarAlerta } from '../services/api';

export default function AlertsScreen({ route }) {
  // Pega parâmetros vindos de outra tela caso existam (ex: botão "Criar Alerta" na HomeScreen)
  const tickerInicial = route?.params?.ticker || '';
  const precoInicial = route?.params?.precoAtual ? String(route.params.precoAtual) : '';

  const [ticker, setTicker] = useState(tickerInicial);
  const [precoAlvo, setPrecoAlvo] = useState(precoInicial);
  const [tipo, setTipo] = useState('VENDA'); // 'COMPRA' ou 'VENDA'
  
  const [alertas, setAlertas] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  // Carrega os alertas ao abrir a tela
  useEffect(() => {
    carregarAlertas();
  }, []);

  const carregarAlertas = async () => {
    setCarregando(true);
    const dados = await listarAlertas();
    setAlertas(dados);
    setCarregando(false);
  };

  const handleCadastrarAlerta = async () => {
    if (!ticker.trim() || !precoAlvo.trim()) {
      Alert.alert('Atenção', 'Preencha o ticker e o preço alvo.');
      return;
    }

    const precoNum = parseFloat(precoAlvo.replace(',', '.'));
    if (isNaN(precoNum) || precoNum <= 0) {
      Alert.alert('Erro', 'Informe um preço válido.');
      return;
    }

    setEnviando(true);

    const novoAlerta = {
      ticker: ticker.toUpperCase().trim(),
      preco_alvo: precoNum,
      tipo: tipo,
    };

    const sucesso = await criarAlerta(novoAlerta);
    setEnviando(false);

    if (sucesso) {
      Alert.alert('Sucesso', 'Alerta cadastrado com sucesso!');
      setTicker('');
      setPrecoAlvo('');
      carregarAlertas(); // Recarrega a lista
    } else {
      Alert.alert('Erro', 'Não foi possível cadastrar o alerta.');
    }
  };

  const handleDeletarAlerta = async (id) => {
    const executarExclusao = async () => {
    const ok = await deletarAlerta(id);
    if (ok) {
      carregarAlertas(); // Recarrega a lista do banco
    } else {
      if (Platform.OS === 'web') {
        alert('Falha ao remover o alerta.');
      } else {
        Alert.alert('Erro', 'Falha ao remover o alerta.');
      }
    }
  };

  // Na WEB, usa o confirm() nativo do navegador
  if (Platform.OS === 'web') {
    const confirmou = window.confirm('Deseja realmente excluir este alerta?');
    if (confirmou) {
      await executarExclusao();
    }
  } else {
    // No CELULAR (iOS/Android), usa o Alert.alert() do React Native
    Alert.alert(
      'Remover Alerta',
      'Deseja realmente excluir este alerta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: executarExclusao },
      ]
    );
  }
};

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.titulo}>Alertas de Preço 🔔</Text>

      {/* Formulário de Cadastro */}
      <View style={styles.cardForm}>
        <Text style={styles.subtitulo}>Novo Alerta</Text>

        <TextInput
          style={styles.input}
          placeholder="Ticker (ex: PETR4)"
          value={ticker}
          onChangeText={setTicker}
          autoCapitalize="characters"
        />

        <TextInput
          style={styles.input}
          placeholder="Preço Alvo (R$)"
          value={precoAlvo}
          onChangeText={setPrecoAlvo}
          keyboardType="numeric"
        />

        {/* Seleção do Tipo: Compra ou Venda */}
        <View style={styles.tipoContainer}>
          <TouchableOpacity
            style={[styles.btnTipo, tipo === 'VENDA' && styles.btnTipoAtivoVenda]}
            onPress={() => setTipo('VENDA')}
          >
            <Text style={[styles.txtTipo, tipo === 'VENDA' && styles.txtTipoAtivo]}>
              Atingir ou Subir (Venda)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnTipo, tipo === 'COMPRA' && styles.btnTipoAtivoCompra]}
            onPress={() => setTipo('COMPRA')}
          >
            <Text style={[styles.txtTipo, tipo === 'COMPRA' && styles.txtTipoAtivo]}>
              Atingir ou Cair (Compra)
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.btnSalvar}
          onPress={handleCadastrarAlerta}
          disabled={enviando}
        >
          {enviando ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.txtBtnSalvar}>Cadastrar Alerta</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Listagem de Alertas */}
      <Text style={[styles.subtitulo, { marginTop: 20 }]}>Seus Alertas Ativos</Text>

      {carregando ? (
        <ActivityIndicator size="large" color="#0052CC" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={alertas}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={
            <Text style={styles.vazioText}>Nenhum alerta cadastrado no momento.</Text>
          }
          renderItem={({ item }) => {
            // Garante leitura das propriedades independente da resposta da API (BD vs Frontend)
            const codigoAtivo = item.codigo_ativo || item.ticker || 'N/A';
            const tipoAlerta = (item.tipo_alerta || item.tipo || 'COMPRA').toUpperCase();
            const precoAlvo = Number(item.preco_alvo || item.preco || 0).toFixed(2);
            const status = item.status || 'PENDENTE';

            return (
              <View style={styles.cardAlerta}>
                <View style={styles.infoAlerta}>
                  {/* Nome do Ativo */}
                  <Text style={styles.tickerAlerta}>{codigoAtivo}</Text>

                  {/* Preço Alvo Configurado */}
                  <Text style={styles.detalheAlerta}>
                    Alvo: <Text style={styles.destaque}>R$ {precoAlvo}</Text>
                  </Text>

                  {/* Badges de Meta (Compra/Venda) e Status (Disparado/Pendente) */}
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, alignItems: 'center' }}>
                    <Text style={[
                      styles.badgeTipo,
                      tipoAlerta === 'COMPRA' ? styles.badgeCompra : styles.badgeVenda
                    ]}>
                      {tipoAlerta === 'COMPRA' ? 'Meta de Compra 🟢' : 'Meta de Venda 🔴'}
                    </Text>

                    {status === 'DISPARADO' && (
                      <Text style={styles.badgeDisparado}>🔥 Atingido</Text>
                    )}
                  </View>
                </View>

                {/* Botão Deletar */}
                <TouchableOpacity
                  style={styles.btnDeletar}
                  onPress={() => handleDeletarAlerta(item.id)}
                >
                  <Text style={styles.txtBtnDeletar}>🗑️</Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F6F8', padding: 20 },
  titulo: { fontSize: 26, fontWeight: 'bold', color: '#172B4D', marginBottom: 15 },
  subtitulo: { fontSize: 18, fontWeight: '600', color: '#172B4D', marginBottom: 10 },
  cardForm: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DFE1E6',
  },
  input: {
    backgroundColor: '#FAFBFC',
    borderWidth: 1,
    borderColor: '#DFE1E6',
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
    marginBottom: 10,
  },
  tipoContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  btnTipo: {
    flex: 1,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#DFE1E6',
    borderRadius: 6,
    alignItems: 'center',
    marginHorizontal: 2,
    backgroundColor: '#FAFBFC',
  },
  btnTipoAtivoVenda: { backgroundColor: '#FFAB00', borderColor: '#FFAB00' },
  btnTipoAtivoCompra: { backgroundColor: '#36B37E', borderColor: '#36B37E' },
  txtTipo: { fontSize: 12, fontWeight: 'bold', color: '#5E6C84' },
  txtTipoAtivo: { color: '#FFF' },
  btnSalvar: {
    backgroundColor: '#0052CC',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  txtBtnSalvar: { color: '#FFF', fontWeight: 'bold', fontSize: 15 },
  cardAlerta: {
    backgroundColor: '#FFF',
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#DFE1E6',
  },
  infoAlerta: { flex: 1 },
  tickerAlerta: { fontSize: 18, fontWeight: 'bold', color: '#091E42' },
  detalheAlerta: { fontSize: 14, color: '#5E6C84', marginTop: 2 },
  destaque: { fontWeight: 'bold', color: '#091E42' },
  badgeTipo: {
    alignSelf: 'flex-start',
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 6,
  },
  badgeCompra: { backgroundColor: '#36B37E' },
  badgeVenda: { backgroundColor: '#FFAB00' },
  btnDeletar: { padding: 8 },
  txtBtnDeletar: { fontSize: 18 },
  nomeEmpresa: { color: '#5E6C84', fontSize: 14 },
  vazioText: { textAlign: 'center', color: '#6B778C', marginTop: 30, fontSize: 14 },
});