import { useRelais } from './store/useRelais'

function App() {
  const { state, currentPerson } = useRelais()

  return (
    <main>
      <h1>Relais</h1>
      <p>Connecté en tant que {currentPerson.name}</p>
      <ul>
        {state.properties.map((property) => (
          <li key={property.id}>{property.name}</li>
        ))}
      </ul>
    </main>
  )
}

export default App
