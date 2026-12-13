def prompt(s,q):
 z=s['z']
 state=f"Year {s['year']+1}/30, cash {s['cash']}, residents {s['pop']}, tax {s['tax']}%, power plants {s['plants']}, unpowered {s['off']}, housing {z['R']}, shops {z['C']}, factories {z['I']}, police {z['S']}, demand R,C,I {s['demand']}, crime {s['crime']}."
 objective="Grow population, keep cash positive. Start with one power plant. Then balance housing and jobs. "
 menu="A power plant $5300; B 3 homes 1 shop; C 2 shops 2 factories; D 2 homes 1 shop 1 factory; E police fire home shop $1450; F 3 factories 1 home; G 3 shops 1 home; H save; I 4 homes; J 4 factories. Zoning includes roads and wires, about $600. Choose one letter." if q==0 else "Choose this year's tax rate from 0, 3, 4, 5, 6, 7, 8 or 9 percent. High taxes slow growth. Reply with one digit."
 return [dict(role='user',content=objective+state+' '+menu)]
def merit(r):
 e=r['end']
 return e['pop']+10*e['score']-12000*(e['min']<=0)
