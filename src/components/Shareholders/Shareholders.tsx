import { useEffect, useState } from 'react';
import { Table } from 'antd';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import axios from 'axios';
import { ShareholderData, RawShareholderData } from '../../types/types';
import styles from './Shareholders.module.scss';

const columns = [
  {
    title: 'Держатель акций',
    dataIndex: 'name',
    key: 'name',
    width: '70%',
  },
  {
    title: '% Доли',
    dataIndex: 'percent',
    key: 'percent',
    width: '30%',
    render: (percent: number) => `${percent.toFixed(2)}%`,
  },
];

export const Shareholders = () => {
  const [data, setData] = useState<ShareholderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Имитация запроса к API с задержкой
        const response = await axios.get<{ data: RawShareholderData[] }>('/api/shareholders', {
          timeout: 3000, // Таймаут 3 секунды
        });

        // В реальном приложении здесь были бы данные с сервера
        // Но мы используем локальные данные для демонстрации
        const processShareholderData = (rawData: RawShareholderData[]) => {
          const holdersMap = new Map<string, number>();
          
          rawData.forEach((item: RawShareholderData) => {
            const holder = item.holder;
            const percent = parseFloat(item.share_percent);
            if (holdersMap.has(holder)) {
              holdersMap.set(holder, holdersMap.get(holder)! + percent / 2);
            } else {
              holdersMap.set(holder, percent / 2);
            }
          });

          // Сортируем держателей по убыванию процента
          let sortedHolders = Array.from(holdersMap.entries())
            .sort((a, b) => b[1] - a[1]);

          // Нормализуем проценты, чтобы сумма была равна 100%
          const totalPercent = sortedHolders.reduce((sum, [_, percent]) => sum + percent, 0);
          const normalizedData = sortedHolders.map(([holder, percent]) => ({
            name: holder,
            percent: Number((percent * 100 / totalPercent).toFixed(3))
          }));
          
          const colors = [
            '#4481C7',  
            '#219653',  
            '#FF6B00',  
            '#A9E1D4',  
            '#FFD6B4',  
            '#FF4D4D',   
            '#9B51E0',  
            '#00C2FF',  
          ];
          
          return normalizedData.map((item, index) => ({
            ...item,
            color: colors[index % colors.length]
          }));
        };

        // Для демонстрации используем локальные данные
        const localData = await import('../../data/data.json');
        const processedData = processShareholderData(localData.SBER);
        
        setData(processedData);
        
      } catch (error) {
        console.error('Error fetching shareholder data:', error);
        // Fallback на локальные данные в случае ошибки
        try {
          const localData = await import('../../data/data.json');
          const holdersMap = new Map<string, number>();
          
          localData.SBER.forEach((item: RawShareholderData) => {
            const holder = item.holder;
            const percent = parseFloat(item.share_percent);
            if (holdersMap.has(holder)) {
              holdersMap.set(holder, holdersMap.get(holder)! + percent / 2);
            } else {
              holdersMap.set(holder, percent / 2);
            }
          });

          let sortedHolders = Array.from(holdersMap.entries())
            .sort((a, b) => b[1] - a[1]);

          const totalPercent = sortedHolders.reduce((sum, [_, percent]) => sum + percent, 0);
          const normalizedData = sortedHolders.map(([holder, percent]) => ({
            name: holder,
            percent: Number((percent * 100 / totalPercent).toFixed(3))
          }));
          
          const colors = [
            '#4481C7',  
            '#219653',  
            '#FF6B00',  
            '#A9E1D4',  
            '#FFD6B4',  
            '#FF4D4D',   
            '#9B51E0',  
            '#00C2FF',  
          ];
          
          const processedData: ShareholderData[] = normalizedData.map((item, index) => ({
            ...item,
            color: colors[index % colors.length]
          }));

          setData(processedData);
        } catch (fallbackError) {
          console.error('Error processing fallback data:', fallbackError);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Мокаем axios для имитации запроса
  useEffect(() => {
    // Интерцептор для перехвата запроса к /api/shareholders
    axios.interceptors.request.use((config) => {
      if (config.url === '/api/shareholders') {
        // Имитируем задержку сети 1-2 секунды
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve(config);
          }, 1000 + Math.random() * 1000);
        });
      }
      return config;
    });

    // Интерцептор для перехвата ответа
    axios.interceptors.response.use(
      (response) => {
        // Возвращаем фиктивный успешный ответ
        return Promise.resolve({
          ...response,
          data: { data: [] } // Пустые данные, так как используем локальные
        });
      },
      (error) => {
        // Можно имитировать ошибку для тестирования
        // return Promise.reject(new Error('Network error'));
        return Promise.resolve({
          data: { data: [] } // Все равно используем локальные данные
        });
      }
    );

    return () => {
      // Очищаем интерцепторы при размонтировании
      axios.interceptors.request.clear();
      axios.interceptors.response.clear();
    };
  }, []);

  const getCurrentDate = () => {
    const date = new Date();
    return date.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <div className={styles.shareholders}>
      <h2 className={styles.shareholders__title}>Структура акционеров</h2>
      <div className={styles.shareholders__content}>
        <div className={styles.shareholders__table}>
          <Table
            loading={loading}
            dataSource={data}
            columns={columns}
            pagination={false}
            rowKey="name"
          />
          <div className={styles.shareholders__date}>
            <p>Дата последнего обновления этой структуры: {getCurrentDate()}</p>
          </div>
        </div>
        <div className={styles.shareholders__chart}>
          <div className={styles['shareholders__chart-container']}>
            <ResponsiveContainer width={400} height={400} >
              <PieChart>
                <Tooltip 
                  content={({ payload }) => {
                    if (payload && payload.length > 0) {
                      return (
                        <div style={{
                          background: 'white',
                          padding: '12px 16px',
                          border: 'none',
                          borderRadius: '8px',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                        }}>
                          <div style={{
                            fontSize: '14px',
                            color: '#262626',
                            marginBottom: '4px'
                          }}>
                            {payload[0].name}
                          </div>
                          <div style={{
                            fontSize: '16px',
                            fontWeight: 500,
                            color: '#262626'
                          }}>
                            {`${payload[0].value.toFixed(2)}%`}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                  cursor={false}
                />
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={90}
                  outerRadius={160}
                  paddingAngle={0}
                  dataKey="percent"
                  nameKey="name"
                  startAngle={90}
                  endAngle={450}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {data.map((entry, index) => (
                    <Cell 
                      key={index} 
                      fill={entry.color}
                      style={{
                        cursor: 'pointer',
                        filter: activeIndex === null || activeIndex === index 
                          ? 'saturate(1)' 
                          : 'saturate(0.35)',
                        transition: 'filter 0.3s ease'
                      }}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className={styles.shareholders__legend}>
              {data.map((entry, index) => (
                <div key={index} className={styles['legend-item']}>
                  <div 
                    className={styles['legend-item__color']} 
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className={styles['legend-item__text']}>
                    {entry.name} ({entry.percent.toFixed(2)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};