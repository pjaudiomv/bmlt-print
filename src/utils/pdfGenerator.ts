import pdfMake from 'pdfmake/build/pdfmake';
import vfsFonts from 'pdfmake/build/vfs_fonts';
import type { TDocumentDefinitions, Content, Column } from 'pdfmake/interfaces';
import htmlToPdfmake from 'html-to-pdfmake';
import QRCode from '@bmlt-enabled/qrcode-svg';
import type { Format, Meeting } from 'bmlt-query-client';
import { WEEKDAY_NAMES } from '@/types/index';

pdfMake.addVirtualFileSystem(vfsFonts);

interface GeneratePdfOptions {
  meetings: Meeting[];
  formats: Format[];
  title: string;
  subtitle?: string;
  customContentHtml?: string;
}

export async function generateMeetingListPdf(options: GeneratePdfOptions): Promise<void> {
  const { meetings, formats, title, subtitle, customContentHtml } = options;
  const formatKeyById = new Map(formats.map((f) => [String(f.id), f.key_string] as const));

  const grouped = groupByWeekday(meetings);
  const content: Content[] = [];
  content.push({ text: title, style: 'title' });
  if (subtitle) content.push({ text: subtitle, style: 'subtitle' });
  content.push({ text: `Generated ${new Date().toLocaleDateString()} — ${meetings.length} meetings`, style: 'meta' });

  const customBlock = renderCustomContent(customContentHtml);
  if (customBlock) content.push(customBlock);

  for (let day = 1; day <= 7; day++) {
    const dayMeetings = grouped.get(day);
    if (!dayMeetings || dayMeetings.length === 0) continue;

    content.push({ text: WEEKDAY_NAMES[day - 1], style: 'dayHeader' });

    for (const meeting of dayMeetings) {
      content.push(renderMeetingBlock(meeting, formatKeyById));
    }
  }

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'LETTER',
    pageMargins: [40, 50, 40, 50],
    content,
    styles: {
      title: { fontSize: 20, bold: true, alignment: 'center', margin: [0, 0, 0, 4] },
      subtitle: { fontSize: 12, alignment: 'center', color: '#444444', margin: [0, 0, 0, 4] },
      meta: { fontSize: 9, alignment: 'center', color: '#777777', margin: [0, 0, 0, 12] },
      dayHeader: { fontSize: 14, bold: true, color: '#4338ca', margin: [0, 12, 0, 6] },
      meetingName: { fontSize: 11, bold: true },
      meetingTime: { fontSize: 11, bold: true, color: '#4338ca' },
      meetingDetail: { fontSize: 9, color: '#333333' },
      meetingFormats: { fontSize: 8, color: '#555555', italics: true }
    },
    defaultStyle: { fontSize: 10, font: 'Roboto' }
  };

  pdfMake.createPdf(docDefinition).download(buildFilename(title));
}

function renderMeetingBlock(meeting: Meeting, formatKeyById: Map<string, string>): Content {
  const time = formatTime(meeting.start_time);
  const duration = formatDuration(meeting.duration_time);
  const address = [meeting.location_street, meeting.location_municipality, meeting.location_province, meeting.location_postal_code_1].filter(Boolean).join(', ');
  const formatKeys = (meeting.format_shared_id_list ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .map((id) => formatKeyById.get(id) ?? id)
    .join(', ');

  const details: Content[] = [
    { text: meeting.meeting_name || 'Unnamed meeting', style: 'meetingName' },
    { text: `${time}${duration ? ` · ${duration}` : ''}`, style: 'meetingTime' }
  ];
  if (meeting.location_text) {
    details.push({ text: meeting.location_text, style: 'meetingDetail' });
  }
  if (address) {
    details.push({ text: address, style: 'meetingDetail' });
  }
  if (meeting.virtual_meeting_link) {
    details.push({ text: meeting.virtual_meeting_link, style: 'meetingDetail', link: meeting.virtual_meeting_link, color: '#4338ca' });
  }
  if (meeting.location_info) {
    details.push({ text: meeting.location_info, style: 'meetingDetail' });
  }
  if (formatKeys) {
    details.push({ text: formatKeys, style: 'meetingFormats' });
  }

  const columns: Column[] = [{ stack: details, width: '*' }];
  if (meeting.virtual_meeting_link) {
    columns.push({ svg: renderQrSvg(meeting.virtual_meeting_link), width: 64, alignment: 'right' });
  }

  return {
    columns,
    columnGap: 12,
    margin: [0, 0, 0, 8],
    unbreakable: true
  };
}

function renderCustomContent(html: string | undefined): Content | null {
  if (!html) return null;
  const trimmed = html.trim();
  if (!trimmed || trimmed === '<p></p>' || trimmed === '<p><br></p>') return null;
  const converted = htmlToPdfmake(trimmed, { window }) as Content;
  return {
    stack: [converted as Content],
    margin: [0, 0, 0, 12]
  } as Content;
}

function renderQrSvg(content: string): string {
  const qr = new QRCode({
    content,
    padding: 1,
    width: 128,
    height: 128,
    color: '#000000',
    background: '#ffffff',
    ecl: 'M',
    join: true,
    container: 'svg-viewbox',
    xmlDeclaration: false
  });
  return qr.svg();
}

function groupByWeekday(meetings: Meeting[]): Map<number, Meeting[]> {
  const map = new Map<number, Meeting[]>();
  for (const meeting of meetings) {
    const day = Number(meeting.weekday_tinyint);
    if (!Number.isFinite(day)) continue;
    if (!map.has(day)) map.set(day, []);
    map.get(day)!.push(meeting);
  }
  for (const list of map.values()) {
    list.sort((a, b) => (a.start_time ?? '').localeCompare(b.start_time ?? '') || (a.meeting_name ?? '').localeCompare(b.meeting_name ?? ''));
  }
  return map;
}

function formatTime(time: string): string {
  const [hStr, mStr] = time.split(':');
  const hours = Number(hStr);
  const minutes = mStr ?? '00';
  if (!Number.isFinite(hours)) return time;
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = ((hours + 11) % 12) + 1;
  return `${h12}:${minutes} ${period}`;
}

function formatDuration(duration: string): string {
  const [hStr, mStr] = duration.split(':');
  const hours = Number(hStr);
  const minutes = Number(mStr);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return '';
  const totalMinutes = hours * 60 + minutes;
  if (totalMinutes === 0) return '';
  if (totalMinutes % 60 === 0) return `${totalMinutes / 60} hr`;
  if (hours === 0) return `${minutes} min`;
  return `${hours} hr ${minutes} min`;
}

function buildFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const date = new Date().toISOString().slice(0, 10);
  return `${slug || 'meeting-list'}-${date}.pdf`;
}
