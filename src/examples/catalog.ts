import { initialQuery } from '../store/queryStore';

export interface QueryExample {
  id: string;
  title: string;
  description: string;
  query: string;
}

export interface ExampleGroup {
  title: string;
  examples: QueryExample[];
}

// Запросы проверены на сервере YADRO. Ответы заглушки лежат в src/mocks/responses.json.
export const exampleGroups: ExampleGroup[] = [
  {
    title: 'Выбор по типу',
    examples: [
      {
        id: 'all-students',
        title: 'Все студенты',
        description: 'Элементы типа Student и их атрибуты',
        query: `for $s in elements("Student")
return { id: $s.Id, name: $s.Name, course: $s.Course, rating: $s.Rating }`,
      },
      {
        id: 'discipline-names',
        title: 'Названия дисциплин',
        description: 'Одно значение вместо объекта',
        query: `for $d in elements("Discipline")
return $d.Name`,
      },
    ],
  },
  {
    title: 'Фильтры',
    examples: [
      {
        id: 'students-course',
        title: 'Студенты второго курса',
        description: 'Сравнение атрибута с числом',
        query: initialQuery,
      },
      {
        id: 'missing-rating',
        title: 'Студенты без рейтинга',
        description: 'Поиск пустого атрибута через null',
        query: `for $s in elements("Student")
where $s.Rating = null
return { id: $s.Id, name: $s.Name, rating: $s.Rating }`,
      },
      {
        id: 'contains-intel',
        title: 'Процессоры Intel',
        description: 'Поиск подстроки функцией contains',
        query: `for $p in elements("Processor")
where contains($p.Name, "Intel")
return { name: $p.Name }`,
      },
    ],
  },
  {
    title: 'Связи и вложенность',
    examples: [
      {
        id: 'enrolled-students',
        title: 'Кто изучает алгоритмы',
        description: 'Переход по связи ENROLLED_IN',
        query: `for $s in elements("Student")
for $d in neighbors($s, "ENROLLED_IN", out)
where $d.Code = "CS101"
return { student: $s.Name, discipline: $d.Name }`,
      },
      {
        id: 'department-students',
        title: 'Студенты по кафедрам',
        description: 'Вложенные элементы через descendants',
        query: `for $dep in elements("Department")
for $s in descendants($dep, "Student")
order by $s.Name ascending
return { department: $dep.Name, student: $s.Name }`,
      },
      {
        id: 'computer-specs',
        title: 'Компьютеры и процессоры',
        description: 'Вложенные объекты в ответе',
        query: `for $c in elements("Computer")
for $p in neighbors($c, "USES_PROCESSOR", out)
return {
    name: $c.Name,
    processor: { name: $p.Name },
    specs: { op: $c.Op, hdd: $c.Hdd }
}`,
      },
    ],
  },
  {
    title: 'Сортировка и вычисления',
    examples: [
      {
        id: 'top-rating',
        title: 'Три лучших рейтинга',
        description: 'order by и limit',
        query: `for $s in elements("Student")
where $s.Rating != null
order by $s.Rating descending
return { name: $s.Name, rating: $s.Rating }
limit 3`,
      },
      {
        id: 'computer-storage',
        title: 'Объём дисков серверов',
        description: 'Вычисление через let и условие and',
        query: `for $c in elements("Computer")
let $mb := $c.Hdd * 1000
where $c.Server = true and $mb >= 500000
order by $mb descending
return { name: $c.Name, storageMb: $mb }`,
      },
    ],
  },
  {
    title: 'Агрегаты',
    examples: [
      {
        id: 'rating-summary',
        title: 'Сводка по рейтингу',
        description: 'count, sum, min и max в одном запросе',
        query: `for $s in elements("Student")
where $s.Rating != null
return {
    total: count($s),
    ratings: sum($s.Rating),
    lowest: min($s.Rating),
    highest: max($s.Rating)
}`,
      },
      {
        id: 'empty-aggregate',
        title: 'Агрегаты по пустой выборке',
        description: 'Что вернёт запрос, если студентов нет',
        query: `for $s in elements("Student")
where $s.Course = 9
return { total: count($s), highest: max($s.Rating) }`,
      },
    ],
  },
  {
    title: 'Ошибки',
    examples: [
      {
        id: 'unknown-variable',
        title: 'Неизвестная переменная',
        description: 'В условии $c вместо $s',
        query: `for $s in elements("Student")
where $c.Course = 2
return { id: $s.Id, name: $s.Name }`,
      },
      {
        id: 'unclosed-string',
        title: 'Незакрытая кавычка',
        description: 'Ошибка разбора в первой строке',
        query: `for $s in elements("Student)
return { name: $s.Name }`,
      },
    ],
  },
];

export const examples = exampleGroups.flatMap((group) => group.examples);
